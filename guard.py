import json
from urllib.request import Request, urlopen
from uuid import UUID
from engine import unique_keys


def request_decision(raw, base_url, *, api_key=None):
    headers = {"Content-Type": "application/json"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"
    request = Request(base_url + "/v1/authorize", data=raw, headers=headers)
    with urlopen(request, timeout=3) as response:
        return response.status, json.loads(response.read(), object_pairs_hook=unique_keys)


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
        if any(type(result.get(k)) is not str or not result[k].strip()
               for k in ("reason", "policy_version", "trace_id")):
            return False
        UUID(result["trace_id"])
        approved = json.loads(snapshot, object_pairs_hook=unique_keys)
        if approved.get("tool") != "create_draft":
            return False
    except (OSError, ValueError, TypeError, RecursionError):
        return False
    execute(approved)
    return True
