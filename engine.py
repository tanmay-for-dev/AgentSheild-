import json
from pathlib import Path
from uuid import uuid4

POLICY = json.loads(Path(__file__).with_name("policy.json").read_text())
EXAMPLE = {"agent_id": "mail-assistant", "tool": "create_draft",
           "arguments": {"mailbox": "support", "to": "team@example.test", "body": "Ticket received."}}


def unique_keys(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("Duplicate key")
    return result


def evaluate(action, policy):
    if type(action) is not dict or set(action) != {"agent_id", "tool", "arguments"}:
        raise ValueError
    agent, tool, args = action["agent_id"], action["tool"], action["arguments"]
    if type(args) is not dict or any(type(s) is not str or not 0 < len(s) <= 100 or not s.strip()
                                    for s in (agent, tool)):
        raise ValueError
    if agent != policy["agent"]:
        return "block", "UNKNOWN_AGENT", "identity", "No policy covers this agent."
    if tool in policy["blocked_tools"]:
        return "block", "TOOL_DENIED", "blocked_tools", "This agent cannot use that tool."
    if tool != "create_draft":
        return "block", "UNKNOWN_TOOL", "default_deny", "No permission exists for this tool."
    if set(args) != {"mailbox", "to", "body"} or any(
        type(v) is not str or not v.strip() or len(v) > 4000 for v in args.values()
    ):
        raise ValueError
    if args["mailbox"] != policy["mailbox"]:
        return "block", "MAILBOX_DENIED", "mailbox", "This mailbox is outside the assigned scope."
    if args["to"] in policy["review_recipients"]:
        return "review", "REVIEW_REQUIRED", "review_recipients", "Pause for human review."
    if args["to"] not in policy["allowed_recipients"]:
        return "block", "RECIPIENT_DENIED", "default_deny", "The recipient is outside the approved list."
    return "allow", "DRAFT_ALLOWED", "allowed_recipients", "This draft matches the mailbox and recipient policy."


def evaluate_request(raw, policy):
    tool = "unknown"
    status = 200
    try:
        if len(raw) > 16384:
            raise ValueError
        action = json.loads(raw.decode("utf-8"), object_pairs_hook=unique_keys)
        decision, code, rule, reason = evaluate(action, policy)
        if action["tool"] in {"create_draft", "send_email", "delete_email"}:
            tool = action["tool"]
    except (ValueError, RecursionError):
        status = 422
        decision, code, rule, reason = "block", "INVALID_REQUEST", "schema", "Check the request fields and types."
    return status, dict(decision=decision, reason_code=code, matched_rule=rule, reason=reason,
                        policy_version=policy["version"], trace_id=str(uuid4())), tool


def handle(raw):
    status, result, _ = evaluate_request(raw, POLICY)
    return status, result
