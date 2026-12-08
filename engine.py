import json
from pathlib import Path
from uuid import uuid4
from output_guard import inspect_output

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
    output = None
    try:
        if len(raw) > 16384:
            raise ValueError
        action = json.loads(raw.decode("utf-8"), object_pairs_hook=unique_keys)
        decision, code, rule, reason = evaluate(action, policy)
        if action["tool"] in {"create_draft", "send_email", "delete_email"}:
            tool = action["tool"]
        if decision == "allow":
            args = action["arguments"]
            output = inspect_output(args["body"], args["to"], policy)
            output.pop("safe_content")
            if output["decision"] != "allow":
                decision = "review" if output["decision"] == "redact" else output["decision"]
                code, rule = output["reason_code"], "output_guard"
                reason = "Draft withheld. Inspect the body and authorize any revised draft again."
    except (ValueError, RecursionError):
        status = 422
        decision, code, rule, reason = "block", "INVALID_REQUEST", "schema", "Check the request fields and types."
    return status, dict(decision=decision, reason_code=code, matched_rule=rule, reason=reason, output=output,
                        policy_version=policy["version"], trace_id=str(uuid4())), tool


def output_request(raw, policy=POLICY):
    metadata = dict(trace_id=str(uuid4()), policy_version=policy["version"])

    def stop(status, code):
        return status, dict(**metadata, decision="block", reason_code=code, safe_content=None, categories=[])

    if len(raw) > 16384:
        return stop(413, "OUTPUT_TOO_LARGE")
    try:
        data = json.loads(raw.decode("utf-8"), object_pairs_hook=unique_keys)
        if type(data) is not dict or set(data) != {"agent_id", "destination", "content"}:
            raise ValueError
        for field, limit in (("agent_id", 100), ("destination", 254), ("content", 16384)):
            value = data[field]
            if type(value) is not str or not value.strip() or len(value) > limit or "\x00" in value:
                raise ValueError
            value.encode("utf-8")
    except (ValueError, RecursionError):
        return stop(422, "INVALID_OUTPUT_REQUEST")
    if data["agent_id"] != policy["agent"]:
        return stop(403, "AGENT_MISMATCH")
    return 200, dict(**metadata, **inspect_output(data["content"], data["destination"], policy))


def handle(raw):
    status, result, _ = evaluate_request(raw, POLICY)
    return status, result
