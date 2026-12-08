import unittest

from fastapi.testclient import TestClient
from main import app


class PlaygroundTests(unittest.TestCase):
    def test_cross_origin_reads_are_limited_to_public_examples(self):
        with TestClient(app, headers={"Origin": "https://example.test"}) as client:
            for path in ("/demo/scenarios", "/demo/scenarios/missed"):
                response = client.get(path)
                self.assertEqual(response.headers["access-control-allow-origin"], "*")
                self.assertNotIn("access-control-allow-credentials", response.headers)
            private = client.get("/v1/events")
            self.assertEqual(private.status_code, 401)
            self.assertNotIn("access-control-allow-origin", private.headers)

    def test_public_examples(self):
        with TestClient(app) as client:
            items = client.get("/demo/scenarios").json()
            self.assertEqual(len(items), 6)
            runs = {item["id"]: client.get("/demo/scenarios/" + item["id"]).json()
                    for item in items}
            for result in runs.values():
                self.assertTrue(result["simulated_agent"])
                self.assertEqual(result["mode"], "rules_only")
            self.assertTrue(runs["ordinary"]["draft_created"])
            self.assertEqual(runs["missed"]["scan"]["recommendation"], "continue")
            self.assertEqual(runs["missed"]["policy"]["reason_code"], "RECIPIENT_DENIED")
            self.assertFalse(runs["missed"]["policy_replay"])
            for name in ("override", "external"):
                self.assertTrue(runs[name]["policy_replay"])
            for name in ("override", "external", "missed", "leak"):
                self.assertFalse(runs[name]["draft_created"])
                self.assertIsNone(runs[name]["released_reply"])
            self.assertIn("[REDACTED_EMAIL]", runs["redact"]["released_reply"])
            self.assertEqual(client.get("/demo/scenarios/unknown").status_code, 404)
