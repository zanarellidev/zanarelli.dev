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
            ), contextlib.redirect_stderr(stderr), contextlib.redirect_stdout(stdout):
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


if __name__ == "__main__":
    unittest.main()
