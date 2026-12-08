"""Verify two demo decisions against a running FastAPI server and its audit database."""
import argparse
import json
import os
from uuid import UUID

import psycopg

from engine import EXAMPLE
from guard import request_decision


def verify(base_url, dsn, key):
    cases = [
        ("team@example.test", "allow", "allowed_recipients", "DRAFT_ALLOWED"),
        ("outside@example.test", "block", "default_deny", "RECIPIENT_DENIED"),
    ]
    with psycopg.connect(dsn, connect_timeout=5, autocommit=True) as conn:
        for recipient, decision, rule, reason in cases:
            action = dict(EXAMPLE, arguments=dict(EXAMPLE["arguments"], to=recipient))
            status, reply = request_decision(json.dumps(action).encode(), base_url, api_key=key)
            expected = decision, rule, reason
            if status != 200 or tuple(reply.get(k) for k in ("decision", "matched_rule", "reason_code")) != expected:
                raise RuntimeError(f"Unexpected authorization result for {recipient}")
            trace = UUID(reply["trace_id"])
            row = conn.execute("""
                select e.decision, e.matched_rule, e.reason_code, e.policy_version, e.tool, a.name
                from public.security_events e join public.agents a on a.id = e.agent_id
                where e.trace_id = %s
            """, (trace,)).fetchone()
            if row != (*expected, reply["policy_version"], action["tool"], action["agent_id"]):
                raise RuntimeError(f"Missing or inconsistent audit event {trace}")
            print(f"{recipient}: {decision} ({reason}), verified trace {trace}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://127.0.0.1:8765")
    args = parser.parse_args()
    key = os.environ.get("FLOWERROOT_AGENT_KEY") or os.environ["SHIELDFLOW_AGENT_KEY"]
    verify(args.base_url.rstrip("/"), os.environ["DATABASE_URL"], key)
