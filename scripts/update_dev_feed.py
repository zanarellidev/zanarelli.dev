#!/usr/bin/env python3
"""Daily engineering & software feed updater for zanarelli.dev."""
from __future__ import annotations

import calendar
import concurrent.futures
import datetime
import email.utils
import hashlib
import html
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Set

import feedparser

USER_AGENT = "ZanarelliDevPortal/1.0 (+https://zanarelli.dev)"

DEV_FEEDS = [
    {"name": "Hacker News", "category": "software", "url": "https://hnrss.org/frontpage?points=150"},
    {"name": "Lobste.rs", "category": "software", "url": "https://lobste.rs/rss"},
    {"name": "InfoQ", "category": "software", "url": "https://feed.infoq.com/"},
    {"name": "The New Stack", "category": "cloud", "url": "https://thenewstack.io/feed/"},
    {"name": "CNCF Blog", "category": "cloud", "url": "https://www.cncf.io/blog/feed/"},
    {"name": "GitHub Blog", "category": "software", "url": "https://github.blog/feed/"},
    {"name": "Cloudflare Blog", "category": "infra", "url": "https://blog.cloudflare.com/rss/"},
    {"name": "Pragmatic Engineer", "category": "software", "url": "https://newsletter.pragmaticengineer.com/feed"},
    {"name": "Martin Fowler", "category": "architecture", "url": "https://martinfowler.com/feed.atom"},
    {"name": "LWN.net", "category": "systems", "url": "https://lwn.net/headlines/rss"},
    {"name": "IEEE Spectrum", "category": "systems", "url": "https://spectrum.ieee.org/feeds/feed.rss"},
    {"name": "The Register", "category": "systems", "url": "https://www.theregister.com/headlines.atom"},
]


def strip_html(raw: str, max_chars: int = 260) -> str:
    if not raw:
        return ""
    text = html.unescape(re.sub(r"<[^>]+>", " ", raw))
    text = re.sub(r"\s+", " ", text).strip()
    return (text[: max_chars - 3].rstrip() + "...") if len(text) > max_chars else text


def parse_ts(entry: Any) -> float:
    for attr in ("published_parsed", "updated_parsed"):
        val = entry.get(attr)
        if val:
            try:
                return float(calendar.timegm(val))
            except Exception:
                pass
    for attr in ("published", "updated"):
        val = entry.get(attr)
        if val:
            try:
                dt = email.utils.parsedate_to_datetime(val)
                if dt:
                    return dt.timestamp()
            except Exception:
                pass
    return time.time()


def is_safe_http_url(url: str) -> bool:
    try:
        parsed = urllib.parse.urlparse(url)
        return parsed.scheme in ("http", "https") and bool(parsed.netloc)
    except Exception:
        return False


def fetch_feed(meta: Dict[str, str]) -> List[Dict[str, Any]]:
    req = urllib.request.Request(meta["url"], headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=12) as resp:
        raw_bytes = resp.read(4 * 1024 * 1024)
    parsed = feedparser.parse(raw_bytes)
    out = []
    now_ts = time.time()
    for entry in parsed.entries[:20]:
        title = strip_html(entry.get("title", ""), 200)
        link = (entry.get("link") or "").strip()
        if not title or not is_safe_http_url(link):
            continue
        ts = parse_ts(entry)
        if ts > now_ts + 3600 or ts < now_ts - 72 * 3600:
            continue
        raw_sum = entry.get("summary") or entry.get("description") or ""
        if meta["name"] == "Hacker News" and "Comments URL:" in raw_sum:
            raw_sum = ""
        cleaned_sum = strip_html(raw_sum, 240)
        if cleaned_sum.lower() in {"comments", "comment"} or cleaned_sum == title:
            cleaned_sum = ""
        out.append({
            "title": title,
            "url": link,
            "source": meta["name"],
            "category": meta["category"],
            "published_ts": ts,
            "published_iso": datetime.datetime.fromtimestamp(ts, datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
            "summary": cleaned_sum,
            "hash": hashlib.sha256(link.split("?", 1)[0].rstrip("/").encode()).hexdigest()[:16],
        })
    return out


def main(out_path: Path | None = None):
    items: List[Dict[str, Any]] = []
    feeds_ok = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        futs = {pool.submit(fetch_feed, f): f for f in DEV_FEEDS}
        for f in concurrent.futures.as_completed(futs):
            try:
                items.extend(f.result())
                feeds_ok += 1
            except Exception as exc:
                print(f"Warning: {futs[f]['name']} feed failed: {exc}", file=sys.stderr)

    if not items:
        raise RuntimeError("No usable RSS items were collected; retaining the existing feed.")

    seen: Set[str] = set()
    deduped = []
    per_source: Dict[str, int] = {}
    for it in sorted(items, key=lambda x: x["published_ts"], reverse=True):
        if it["hash"] in seen or per_source.get(it["source"], 0) >= 4:
            continue
        seen.add(it["hash"])
        per_source[it["source"]] = per_source.get(it["source"], 0) + 1
        deduped.append(it)

    if out_path is None:
        out_path = Path(__file__).resolve().parent.parent / "data" / "dev-feed.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "updated_at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        "feeds_ok": feeds_ok,
        "feeds_total": len(DEV_FEEDS),
        "items": deduped[:36],
    }
    out_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Updated {out_path}: feeds_ok={feeds_ok}/{len(DEV_FEEDS)}, items={len(payload['items'])}")


if __name__ == "__main__":
    main()
