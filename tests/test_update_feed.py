import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts import update_dev_feed as feed


class UpdateFeedTests(unittest.TestCase):
    def run_main(self, fetch):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "dev-feed.json"
            output.write_text("previous", encoding="utf-8")
            stderr, stdout = io.StringIO(), io.StringIO()
            with patch.object(feed, "DEV_FEEDS", [{"name": "A"}, {"name": "B"}]), patch.object(
                feed, "fetch_feed", side_effect=fetch
            ), patch.object(feed, "collect_contributions", return_value=[]), contextlib.redirect_stderr(
                stderr
            ), contextlib.redirect_stdout(stdout):
                try:
                    feed.main(output)
                except RuntimeError:
                    pass
            return output.read_text(encoding="utf-8"), stderr.getvalue()

    def test_failed_collection_keeps_the_previous_feed(self):
        content, errors = self.run_main(OSError("offline"))
        self.assertEqual(content, "previous")
        self.assertIn("A feed failed: offline", errors)

    def test_partial_failure_writes_what_was_collected(self):
        item = {"title": "t", "url": "https://example.com", "source": "A", "published_ts": 1, "hash": "h"}

        def fetch(meta):
            if meta["name"] == "B":
                raise OSError("offline")
            return [item]

        content, _ = self.run_main(fetch)
        payload = json.loads(content)
        self.assertEqual((payload["feeds_ok"], len(payload["items"])), (1, 1))

    def test_unavailable_contributions_keep_the_published_ones(self):
        published = [{"repo": "o/r", "title": "t", "url": "https://example.com", "merged_at": "2026-01-01T00:00:00Z"}]
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "dev-feed.json"
            output.write_text(json.dumps({"contributions": published}), encoding="utf-8")
            for failure in ({"side_effect": OSError("rate limit")}, {"return_value": []}):
                with patch.object(feed, "collect_contributions", **failure), contextlib.redirect_stderr(io.StringIO()):
                    self.assertEqual(feed.contributions_or_previous(output), published)

    def test_only_public_third_party_pull_requests_are_listed_newest_first(self):
        def pr(number, owner="o", private=False):
            return {
                "title": f"pr {number}",
                "url": f"https://github.com/{owner}/r/pull/{number}",
                "mergedAt": f"2026-0{number}-01T00:00:00Z",
                "repository": {"nameWithOwner": f"{owner}/r", "isPrivate": private, "owner": {"login": owner}},
            }

        found = feed.parse_contributions([pr(1), pr(2, owner=feed.OWNER), pr(3, private=True), pr(4)])
        self.assertEqual([(item["repo"], item["title"]) for item in found], [("o/r", "pr 4"), ("o/r", "pr 1")])

    def test_entries_become_items_only_when_recent_and_stable(self):
        now = 1_000_000_000.0
        meta = {"name": "Tool", "category": "ferramentas", "release": True}

        def item(title, age, meta=meta):
            entry = {"title": title, "link": "https://example.com/x", "summary": f"{title} - notes"}
            with patch.object(feed, "parse_ts", return_value=now - age):
                return feed.to_item(entry, meta, now)

        stable = item("Release v1.0.0", 60)
        self.assertEqual((stable["title"], stable["summary"]), ("Tool v1.0.0", ""))
        self.assertIsNone(item("v1.1.0-rc.1", 60))
        self.assertIsNone(item("v0.9.0", feed.MAX_AGE_SECONDS + 1))
        self.assertEqual(item("Post", 60, {"name": "Blog", "category": "pratica"})["summary"], "- notes")

    def test_prereleases_are_recognised(self):
        for title in ("0.174.0-alpha.9", "v1.113.0-dev.2", "v0.34.1rc0", "v1.112.0-rc.2", "v0.72.0-preview.0"):
            self.assertRegex(title, feed.PRERELEASE)
        for title in ("v2.1.332", "v0.40.20", "0.173.0"):
            self.assertNotRegex(title, feed.PRERELEASE)

    def test_strip_html_respects_word_boundaries(self):
        raw = "<p>Alpha beta gamma delta epsilon zeta.</p><p>The post Story appeared first on Blog.</p>"
        self.assertEqual(feed.strip_html(raw, 28), "Alpha beta gamma delta...")
        self.assertEqual(feed.strip_html(raw, 100), "Alpha beta gamma delta epsilon zeta.")


if __name__ == "__main__":
    unittest.main()
