import importlib.util
import os
import unittest
from datetime import datetime, timezone
from unittest.mock import patch
from uuid import uuid4

from check_supabase import cases
from engine import POLICY


AVAILABLE = all(importlib.util.find_spec(name) for name in ("fastapi", "psycopg", "httpx"))


@unittest.skipUnless(AVAILABLE, "Install requirements-check.txt to exercise FastAPI routes")
class RouteTests(unittest.TestCase):
    def setUp(self):
        from fastapi.testclient import TestClient
        from main import app
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        self.headers = {"Authorization": "Bearer synthetic-test-key"}
        env = patch.dict(os.environ, DATABASE_URL="stub", FLOWERROOT_ANALYZER="rules")
        env.start()
        self.addCleanup(env.stop)
        connection = patch("decision_store.psycopg.connect")
        self.conn = connection.start().return_value.__enter__.return_value
        self.addCleanup(connection.stop)

    def test_missing_key_rejected_on_all_routes(self):
        for path in ("/v1/scan", "/v1/authorize", "/v1/inspect-output"):
            self.assertEqual(self.client.post(path, json={}).status_code, 401)
        self.assertEqual(self.client.get("/v1/events").status_code, 401)
        self.conn.execute.assert_not_called()

    def test_all_stages_round_trip_through_fastapi(self):
        agent = uuid4()
        for route, payload, stage, outcome, code in cases():
            self.conn.execute.return_value.fetchone.return_value = (agent, "mail-assistant", "demo-1", POLICY)
            response = self.client.post("/v1/" + route, json=payload, headers=self.headers)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.headers["cache-control"], "no-store")
            trace, owner, version, tool, decision, rule, reason, category = self.conn.execute.call_args.args[1]
            self.assertEqual((owner, trace, reason), (agent, response.json()["trace_id"], code))
            self.conn.execute.return_value.fetchone.return_value = (agent, "mail-assistant")
            self.conn.execute.return_value.fetchall.return_value = [
                (trace, datetime.now(timezone.utc), version, tool, decision, rule, reason, category)]
            history = self.client.get("/v1/events", headers=self.headers, params={"trace_id": trace, "stage": stage})
            self.assertEqual(history.status_code, 200)
            self.assertEqual(history.headers["cache-control"], "no-store")
            event = history.json()["events"][0]
            self.assertEqual((event["stage"], event["outcome"], event["trace_id"]), (stage, outcome, trace))
            self.assertNotIn("FLOWERROOT_CANARY", history.text)
            self.assertNotIn("demo@example.test", history.text)

    def test_bad_filters(self):
        for params in ({"limit": 0}, {"limit": 101}, {"stage": "other"}, {"trace_id": "bad"}, {"cursor": "bad"}):
            self.assertEqual(self.client.get("/v1/events", headers=self.headers, params=params).status_code, 422)
        self.conn.execute.assert_not_called()

    def test_revoked_key_rejected(self):
        self.conn.execute.return_value.fetchone.return_value = None
        self.assertEqual(self.client.get("/v1/events", headers=self.headers).status_code, 401)
