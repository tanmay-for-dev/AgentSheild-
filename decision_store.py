import hashlib
import os
from datetime import datetime
from uuid import UUID

import psycopg

from engine import evaluate_request, output_request
from scanner import scan_request


HISTORY_SQL = """
    select e.trace_id, e.created_at, e.policy_version, e.tool, e.decision,
           e.matched_rule, e.reason_code, e.scanner_category
    from public.security_events e
    where e.agent_id = %s
      and (%s::uuid is null or e.trace_id = %s::uuid)
      and (%s::text is null or e.decision = %s::text)
      and (%s::text is null or
           case e.tool when 'input_scan' then 'scan'
                       when 'output_inspection' then 'output'
                       else 'authorize' end = %s::text)
      and (%s::timestamptz is null or (e.created_at, e.trace_id) < (%s::timestamptz, %s::uuid))
      and exists (select 1 from public.api_keys k where k.agent_id = e.agent_id
                  and k.key_hash = %s and k.revoked_at is null)
    order by e.created_at desc, e.trace_id desc
    limit %s
"""


def event_record(row):
    trace, created, version, tool, decision, rule, code, category = row
    stage = {"input_scan": "scan", "output_inspection": "output"}.get(tool, "authorize")
    outcome = {"SCAN_CONTINUE": "continue", "EMAIL_REDACTED": "redact"}.get(code, decision)
    if stage == "authorize":
        outcome = decision
    return dict(trace_id=str(trace), created_at=created.isoformat(), policy_version=version,
                stage=stage, tool=tool if stage == "authorize" else None, decision=decision,
                outcome=outcome, matched_rule=rule, reason_code=code, category=category)


def list_events(api_key, trace_id=None, stage=None, decision=None, limit=25, cursor=None):
    before = before_id = None
    try:
        if cursor is not None:
            timestamp, token = cursor.split("|")
            before, before_id = datetime.fromisoformat(timestamp), UUID(token)
            if before.tzinfo is None:
                raise ValueError
    except (ValueError, OverflowError):
        return 422, {"error": "Invalid event cursor"}
    dsn = os.environ.get("DATABASE_URL")
    if not dsn:
        return 503, {"error": "Decision store unavailable"}
    digest = hashlib.sha256(api_key.encode()).digest()
    try:
        with psycopg.connect(dsn, connect_timeout=4, prepare_threshold=None) as conn:
            row = conn.execute("""
                select a.id, a.name from public.api_keys k
                join public.agents a on a.id = k.agent_id
                where k.key_hash = %s and k.revoked_at is null
            """, (digest,)).fetchone()
            if row is None:
                return 401, {"error": "Invalid agent key"}
            agent_id, name = row
            rows = conn.execute(HISTORY_SQL, (agent_id, trace_id, trace_id, decision, decision,
                                             stage, stage, before, before, before_id, digest, limit + 1)).fetchall()
    except psycopg.Error:
        return 503, {"error": "Decision store unavailable"}
    events = [event_record(row) for row in rows[:limit]]
    following = None
    if len(rows) > limit:
        last = events[-1]
        following = last["created_at"] + "|" + last["trace_id"]
    return 200, {"agent": name, "events": events, "next_cursor": following}


def authorize_and_record(raw, api_key):
    return evaluate_and_record(raw, api_key, stage="authorize")


def scan_and_record(raw, api_key):
    return evaluate_and_record(raw, api_key, stage="scan")


def inspect_and_record(raw, api_key):
    return evaluate_and_record(raw, api_key, stage="output")


def evaluate_and_record(raw, api_key, *, stage):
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
            if stage == "scan":
                status, result = scan_request(raw, name)
                if status != 200:
                    return status, result
                tool = "input_scan"
                decision = {"continue": "allow", "review": "review", "block": "block"}[result["recommendation"]]
                category = next((f["category"] for f in result["findings"]
                                 if f["recommendation"] == result["recommendation"]), None)
                matched = result["scanner_version"]
                context = result["context"]
                if context["status"] == "analyzed":
                    matched += "+context-1/" + context["model"]
                elif context["status"] == "unavailable":
                    matched += "+context-unavailable"
                    category = category or "analysis_unavailable"
                code = "SCAN_" + result["recommendation"].upper()
            elif stage == "output":
                status, result = output_request(raw, dict(rules, agent=name, version=version))
                if status != 200:
                    return status, result
                tool = "output_inspection"
                decision = "allow" if result["decision"] == "redact" else result["decision"]
                matched, code = result["guard_version"], result["reason_code"]
                category = next(iter(result["categories"]), None)
            else:
                status, result, tool = evaluate_request(raw, dict(rules, agent=name, version=version))
                decision, matched, code = result["decision"], result["matched_rule"], result["reason_code"]
                category = next(iter((result.get("output") or {}).get("categories", [])), None)
            conn.execute("""
                insert into public.security_events
                (trace_id, agent_id, policy_version, tool, decision, matched_rule, reason_code, scanner_category)
                values (%s, %s, %s, %s, %s, %s, %s, %s)
            """, (result["trace_id"], agent_id, version, tool, decision, matched, code, category))
        return status, result
    except psycopg.Error:
        return 503, {"error": "Decision store unavailable"}
