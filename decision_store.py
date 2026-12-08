import hashlib
import os

import psycopg

from engine import evaluate_request


def authorize_and_record(raw, api_key):
    dsn = os.environ.get("DATABASE_URL")
    if not dsn:
        return 503, {"error": "Decision store unavailable"}
    digest = hashlib.sha256(api_key.encode()).digest()
    try:
        with psycopg.connect(dsn, connect_timeout=4, prepare_threshold=None) as conn:
            row = conn.execute("""
                select a.id, a.name, a.active_policy_version, p.rules
                from public.api_keys k join public.agents a on a.id = k.agent_id
                left join public.policies p on (p.agent_id, p.version) = (a.id, a.active_policy_version)
                where k.key_hash = %s and k.revoked_at is null
            """, (digest,)).fetchone()
            if row is None:
                return 401, {"error": "Invalid agent key"}
            agent_id, name, version, rules = row
            if (not isinstance(rules, dict) or not isinstance(rules.get("mailbox"), str)
                    or any(not isinstance(rules.get(field), list)
                           or not all(isinstance(v, str) for v in rules[field])
                           for field in ("blocked_tools", "allowed_recipients", "review_recipients"))):
                return 503, {"error": "Active policy unavailable"}
            status, result, tool = evaluate_request(raw, dict(rules, agent=name, version=version))
            conn.execute("""
                insert into public.security_events
                (trace_id, agent_id, policy_version, tool, decision, matched_rule, reason_code)
                values (%s, %s, %s, %s, %s, %s, %s)
            """, (result["trace_id"], agent_id, version, tool, result["decision"],
                  result["matched_rule"], result["reason_code"]))
        return status, result
    except psycopg.Error:
        return 503, {"error": "Decision store unavailable"}
