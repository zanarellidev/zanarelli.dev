#!/usr/bin/env python3
"""Daily AI engineering feed and open source contributions for zanarelli.dev."""
from __future__ import annotations

import calendar
import concurrent.futures
import datetime
import email.utils
import hashlib
import html
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Set

import feedparser

USER_AGENT = "ZanarelliDevPortal/1.0 (+https://zanarelli.dev)"

def release_feed(name: str, category: str, repo: str) -> Dict[str, Any]:
    return {"name": name, "category": category, "url": f"https://github.com/{repo}/releases.atom", "release": True}


DEV_FEEDS = [
    release_feed("Claude Code", "ferramentas", "anthropics/claude-code"),
    release_feed("Codex CLI", "ferramentas", "openai/codex"),
    release_feed("Gemini CLI", "ferramentas", "google-gemini/gemini-cli"),
    {"name": "GitHub Changelog", "category": "ferramentas", "url": "https://github.blog/changelog/feed/"},
    {"name": "MCP Blog", "category": "ferramentas", "url": "https://blog.modelcontextprotocol.io/index.xml"},
    {"name": "OpenAI", "category": "modelos", "url": "https://openai.com/news/rss.xml"},
    {"name": "Hugging Face", "category": "modelos", "url": "https://huggingface.co/blog/feed.xml"},
    {"name": "Google Research", "category": "modelos", "url": "https://research.google/blog/rss/"},
    release_feed("Ollama", "infra", "ollama/ollama"),
    release_feed("vLLM", "infra", "vllm-project/vllm"),
    release_feed("LiteLLM", "infra", "BerriAI/litellm"),
    {"name": "AWS Machine Learning", "category": "infra", "url": "https://aws.amazon.com/blogs/machine-learning/feed/"},
    {"name": "CNCF Blog", "category": "infra", "url": "https://www.cncf.io/blog/feed/"},
    {"name": "Simon Willison", "category": "pratica", "url": "https://simonwillison.net/atom/everything/"},
    {"name": "GitHub AI & ML", "category": "pratica", "url": "https://github.blog/ai-and-ml/feed/"},
]

PRERELEASE = re.compile(r"(?i)alpha|beta|nightly|preview|[-.]dev\b|rc[-.]?\d")
MAX_AGE_SECONDS = 7 * 24 * 3600

# Merged pull requests authored by the owner in public repositories owned by others.
# GraphQL, not search: GitHub refuses to search this author without a login.
OWNER = "zanarellidev"
CONTRIBUTIONS_QUERY = """
query($login: String!, $cursor: String) {
  user(login: $login) {
    pullRequests(first: 100, after: $cursor, states: MERGED) {
      pageInfo { hasNextPage endCursor }
      nodes { title url mergedAt repository { nameWithOwner isPrivate owner { login } } }
    }
  }
}
"""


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


def summarize(entry: Any, title: str) -> str:
    raw = entry.get("summary") or entry.get("description") or ""
    # Some feeds open the summary by repeating the title.
    return strip_html(strip_html(raw, 600).removeprefix(title).strip(), 240)


def to_item(entry: Any, meta: Dict[str, Any], now_ts: float) -> Dict[str, Any] | None:
    """Return the published form of a feed entry, or None when it does not belong in the radar."""
    release = meta.get("release", False)
    title = strip_html(entry.get("title", ""), 200)
    link = (entry.get("link") or "").strip()
    ts = parse_ts(entry)
    if not title or not is_safe_http_url(link) or not now_ts - MAX_AGE_SECONDS <= ts <= now_ts + 3600:
        return None
    if release:
        if PRERELEASE.search(title):
            return None
        title = f"{meta['name']} {title.removeprefix('Release ')}"
    return {
        "title": title,
        "url": link,
        "source": meta["name"],
        "category": meta["category"],
        "published_ts": ts,
        "published_iso": datetime.datetime.fromtimestamp(ts, datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        # Release notes are long change lists that say little in two lines.
        "summary": "" if release else summarize(entry, title),
        "hash": hashlib.sha256(link.split("?", 1)[0].rstrip("/").encode()).hexdigest()[:16],
    }


def fetch_feed(meta: Dict[str, Any]) -> List[Dict[str, Any]]:
    req = urllib.request.Request(meta["url"], headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=12) as resp:
        raw_bytes = resp.read(4 * 1024 * 1024)
    now_ts = time.time()
    items = (to_item(entry, meta, now_ts) for entry in feedparser.parse(raw_bytes).entries[:20])
    return [item for item in items if item]


def parse_contributions(nodes: List[Dict[str, Any]]) -> List[Dict[str, str]]:
    found = []
    for node in nodes:
        repo = node["repository"]
        if repo["isPrivate"] or repo["owner"]["login"] == OWNER or not is_safe_http_url(node["url"]):
            continue
        found.append(
            {"repo": repo["nameWithOwner"], "title": node["title"], "url": node["url"], "merged_at": node["mergedAt"]}
        )
    return sorted(found, key=lambda pr: pr["merged_at"], reverse=True)


def collect_contributions() -> List[Dict[str, str]]:
    # Removed from the environment so it is gone before any feed is parsed.
    token = os.environ.pop("GITHUB_TOKEN", "")
    if not token:
        raise RuntimeError("GITHUB_TOKEN is not set")
    nodes: List[Dict[str, Any]] = []
    cursor = None
    while True:
        body = json.dumps({"query": CONTRIBUTIONS_QUERY, "variables": {"login": OWNER, "cursor": cursor}})
        req = urllib.request.Request(
            "https://api.github.com/graphql",
            data=body.encode(),
            headers={"User-Agent": USER_AGENT, "Authorization": f"Bearer {token}"},
        )
        with urllib.request.urlopen(req, timeout=20) as resp:
            page = json.load(resp)["data"]["user"]["pullRequests"]
        nodes += page["nodes"]
        if not page["pageInfo"]["hasNextPage"]:
            return parse_contributions(nodes)
        cursor = page["pageInfo"]["endCursor"]


def previous_contributions(path: Path) -> List[Dict[str, str]]:
    try:
        return json.loads(path.read_text(encoding="utf-8"))["contributions"]
    except (OSError, ValueError, KeyError, TypeError):
        return []


def contributions_or_previous(path: Path) -> List[Dict[str, str]]:
    """An unavailable or empty answer never erases what is already published."""
    try:
        found = collect_contributions()
    except Exception as exc:
        print(f"Warning: contributions failed: {exc}", file=sys.stderr)
        found = []
    return found or previous_contributions(path)


def main(out_path: Path | None = None):
    if out_path is None:
        out_path = Path(__file__).resolve().parent.parent / "data" / "dev-feed.json"
    contributions = contributions_or_previous(out_path)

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

    out_path.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "updated_at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        "feeds_ok": feeds_ok,
        "feeds_total": len(DEV_FEEDS),
        "items": deduped[:48],
        "contributions": contributions,
    }
    out_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Updated {out_path}: feeds_ok={feeds_ok}/{len(DEV_FEEDS)}, items={len(payload['items'])}, "
          f"contributions={len(payload['contributions'])}")


if __name__ == "__main__":
    main()
