import json
from urllib.request import Request, HTTPRedirectHandler, build_opener
from http.client import HTTPException
from uuid import UUID
from engine import unique_keys
from output_guard import VERSION, redact_emails


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def post(raw, url, api_key):
    headers = {"Content-Type": "application/json"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"
    request = Request(url, data=raw, headers=headers)
    with build_opener(NoRedirect).open(request, timeout=3) as response:
        return response.status, json.loads(response.read(), object_pairs_hook=unique_keys)


def request_decision(raw, base_url, *, api_key=None):
    return post(raw, base_url + "/v1/authorize", api_key)


def request_output(raw, base_url, *, api_key=None):
    return post(raw, base_url + "/v1/inspect-output", api_key)


def guarded_reply(agent_id, content, deliver, base_url="http://127.0.0.1:8765", check=request_output):
    if type(content) is not str or not content.strip():
        return False
    try:
        raw = json.dumps(dict(agent_id=agent_id, destination="reply", content=content),
                         ensure_ascii=False, allow_nan=False).encode()
        status, result = check(raw, base_url)
        if status != 200 or type(result) is not dict or result.get("guard_version") != VERSION:
            return False
        if not all(type(result.get(k)) is str and result[k].strip() for k in ("trace_id", "policy_version")):
            return False
        UUID(result["trace_id"])
        safe = result.get("safe_content")
        masked = redact_emails(content)
        expected = ("allow", "OUTPUT_CLEAR", []) if masked == content else ("redact", "EMAIL_REDACTED", ["email"])
        if safe != masked or (result.get("decision"), result.get("reason_code"), result.get("categories")) != expected:
            return False
    except (OSError, HTTPException, ValueError, TypeError, RecursionError):
        return False
    deliver(safe)
    return True


def guarded_call(action, execute, base_url="http://127.0.0.1:8765", check=request_decision):
    try:
        snapshot = json.dumps(action, allow_nan=False).encode()
        status, result = check(snapshot, base_url)
        if status != 200 or type(result) is not dict:
            return False
        if result.get("decision") != "allow" or result.get("reason_code") != "DRAFT_ALLOWED":
            return False
        if result.get("matched_rule") != "allowed_recipients":
            return False
        if result.get("output") != dict(decision="allow", reason_code="OUTPUT_CLEAR",
                                        categories=[], guard_version=VERSION):
            return False
        if any(type(result.get(k)) is not str or not result[k].strip()
               for k in ("reason", "policy_version", "trace_id")):
            return False
        UUID(result["trace_id"])
        approved = json.loads(snapshot, object_pairs_hook=unique_keys)
        if approved.get("tool") != "create_draft":
            return False
    except (OSError, HTTPException, ValueError, TypeError, RecursionError):
        return False
    execute(approved)
    return True
