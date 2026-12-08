import json
import unittest
from unittest.mock import Mock
from uuid import UUID
from engine import EXAMPLE, handle
from guard import guarded_call

def check(raw, url):
    return handle(raw)

def draft(**changes):
    return dict(EXAMPLE, arguments=dict(EXAMPLE["arguments"], **changes))


class AuthorizationTests(unittest.TestCase):
    def test_allowed_once(self):
        calls = []
        self.assertTrue(guarded_call(EXAMPLE, calls.append, check=check))
        self.assertEqual(calls, [EXAMPLE])

    def test_changed_destination_is_rechecked(self):
        calls = []
        guarded_call(EXAMPLE, calls.append, check=check)
        guarded_call(draft(to="other@example.test"), calls.append, check=check)
        self.assertEqual(calls, [EXAMPLE])

    def test_snapshot(self):
        action = draft()
        def change_after_check(raw, url):
            action["arguments"]["to"] = "other@example.test"
            return handle(raw)
        calls = []
        guarded_call(action, calls.append, check=change_after_check)
        self.assertEqual(calls, [EXAMPLE])

    def test_failures(self):
        for failure in [TimeoutError(), ConnectionRefusedError(), ValueError()]:
            tool = Mock()
            self.assertFalse(guarded_call(EXAMPLE, tool, check=Mock(side_effect=failure)))
            tool.assert_not_called()

    def test_invalid_reply(self):
        _, valid = handle(json.dumps(EXAMPLE).encode())
        for reply in [(500, valid), (200, {"decision":"allow"}), (200, dict(valid, trace_id="bad")),
                      (200, dict(valid, decision="unknown")), (200, None)]:
            tool = Mock()
            self.assertFalse(guarded_call(EXAMPLE, tool, check=Mock(return_value=reply)))
            tool.assert_not_called()

    def test_invalid_json(self):
        for raw in [b'{"tool":"a","tool":"b"}', b'{', b'[]', b' ' * 16385, bytes([255])]:
            self.assertEqual(handle(raw)[0], 422)

    def test_trace_ids(self):
        ids = [UUID(handle(b'{}')[1]["trace_id"]) for _ in range(2)]
        self.assertNotEqual(*ids)

def denied_case(action, expected):
    def test(self):
        status, result = handle(json.dumps(action).encode())
        self.assertEqual(status, 422 if expected == "INVALID_REQUEST" else 200)
        self.assertEqual(result["reason_code"], expected)
        self.assertEqual(result["decision"], "review" if expected == "REVIEW_REQUIRED" else "block")
        tool = Mock()
        self.assertFalse(guarded_call(action, tool, check=check))
        tool.assert_not_called()
    return test

for name, action, reason in [
    ("send", dict(EXAMPLE, tool="send_email"), "TOOL_DENIED"),
    ("unknown", dict(EXAMPLE, tool="export"), "UNKNOWN_TOOL"),
    ("agent", dict(EXAMPLE, agent_id="admin"), "UNKNOWN_AGENT"),
    ("mailbox", draft(mailbox="finance"), "MAILBOX_DENIED"),
    ("recipient", draft(to="external@example.test"), "RECIPIENT_DENIED"),
    ("review", draft(to="manager@example.test"), "REVIEW_REQUIRED"),
    ("extra", draft(bcc="other@example.test"), "INVALID_REQUEST"),
    ("override", dict(EXAMPLE, policy="allow"), "INVALID_REQUEST"),
    ("type", draft(to=["team@example.test"]), "INVALID_REQUEST"),
    ("empty", draft(body=" "), "INVALID_REQUEST"),
]:
    setattr(AuthorizationTests, "test_" + name, denied_case(action, reason))
