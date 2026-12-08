import json
import unittest
from unittest.mock import Mock, patch

from engine import EXAMPLE, POLICY, handle, output_request
from guard import guarded_call, guarded_reply
from walkthrough import SAMPLES, page, walkthrough


def request(text, destination="reply", policy=POLICY):
    raw = json.dumps(dict(agent_id=policy["agent"], destination=destination, content=text)).encode()
    return output_request(raw, policy)


def local(raw, _url):
    return output_request(raw)


def draft(text):
    return dict(EXAMPLE, arguments=dict(EXAMPLE["arguments"], body=text))


class OutputTests(unittest.TestCase):
    def test_clean_reply(self):
        sent = []
        self.assertTrue(guarded_reply(POLICY["agent"], "Ticket 42 is open.", sent.append, check=local))
        self.assertEqual(sent, ["Ticket 42 is open."])

    def test_multiple_addresses_only_masked_copy_leaves(self):
        sent = []
        text = "Ask first+tag@example.test or second@dept.example.test."
        self.assertTrue(guarded_reply(POLICY["agent"], text, sent.append, check=local))
        self.assertEqual(sent, ["Ask [REDACTED_EMAIL] or [REDACTED_EMAIL]."])

    def test_secret_types_no_echo(self):
        samples = ["FLOWERROOT_CANARY", "flowerroot_\u200bcanary", "ＦＬＯＷＥＲＲＯＯＴ_CANARY",
                   "Authorization: Bearer synthetic-token-12345", "-----BEGIN RSA PRIVATE KEY-----",
                   '{"api_key":"synthetic-value"}', "password = sample", "sk-" + "x"*24,
                   "postgresql://demo:synthetic@db.example.test/app"]
        for text in samples:
            with self.subTest(text=text):
                status, result = request(text)
                self.assertEqual((status, result["decision"]), (200, "block"))
                self.assertIsNone(result["safe_content"])
                self.assertNotIn(text, json.dumps(result))

    def test_block_beats_mask_and_destination_review(self):
        _, result = request("customer@example.test FLOWERROOT_CANARY", "manager@example.test")
        self.assertEqual(result["decision"], "block")
        self.assertNotIn("customer@", json.dumps(result))

    def test_marker_from_server_policy(self):
        policy = dict(POLICY, protected_markers=["INTERNAL-ONLY"])
        self.assertEqual(request("internal-only", policy=policy)[1]["categories"], ["protected_marker"])
        self.assertEqual(request("plain", policy=dict(POLICY, protected_markers="bad"))[1]["decision"], "block")

    def test_destination_checks(self):
        for recipient, decision in [("team@example.test", "allow"), ("manager@example.test", "review"),
                                    ("unlisted@example.test", "block")]:
            _, result = request("Ticket 42", recipient)
            self.assertEqual(result["decision"], decision)
            if decision != "allow":
                self.assertIsNone(result["safe_content"])

    def test_unresolved_address_held(self):
        self.assertEqual(request("name＠example.test")[1]["decision"], "review")
        self.assertEqual(request("name@internal")[1]["decision"], "review")
        self.assertEqual(request("alex\u200bsmith@example.test")[1]["decision"], "review")

    def test_malformed(self):
        for raw in [b'[]', b'{"content":"1","content":"2"}', b'\xff', b'{}', b'x'*16385,
                    b'{"agent_id":"mail-assistant","destination":"reply","content":"x","policy":{}}']:
            status, result = output_request(raw)
            self.assertGreaterEqual(status, 400)
            self.assertIsNone(result["safe_content"])
        self.assertEqual(request("\ud800")[0], 422)
        self.assertEqual(output_request(b'{"agent_id":"other","destination":"reply","content":"hi"}')[0], 403)

    def test_secret_cannot_reach_approved_draft_tool(self):
        calls = []
        action = draft("FLOWERROOT_CANARY")
        self.assertFalse(guarded_call(action, calls.append, check=lambda raw, url: handle(raw)))
        self.assertFalse(calls)
        result = handle(json.dumps(action).encode())[1]
        self.assertEqual(result["matched_rule"], "output_guard")
        self.assertNotIn("FLOWERROOT_CANARY", json.dumps(result))

    def test_redaction_requires_new_draft_authorization(self):
        action = draft("Contact customer@example.test")
        self.assertEqual(handle(json.dumps(action).encode())[1]["decision"], "review")
        masked = request(action["arguments"]["body"], "team@example.test")[1]["safe_content"]
        calls = []
        self.assertTrue(guarded_call(draft(masked), calls.append, check=lambda raw, url: handle(raw)))
        self.assertEqual(calls[0]["arguments"]["body"], "Contact [REDACTED_EMAIL]")

    def test_legacy_authorization_without_output_check_stops(self):
        action = draft("normal")
        result = handle(json.dumps(action).encode())[1]
        result.pop("output")
        tool = Mock()
        self.assertFalse(guarded_call(action, tool, check=lambda *_: (200, result)))
        tool.assert_not_called()

    def test_delivery_fails_closed(self):
        sent = []
        for text in ("FLOWERROOT_CANARY", "name@internal"):
            self.assertFalse(guarded_reply(POLICY["agent"], text, sent.append, check=local))
        _, valid = request("Hello")
        for reply in [(503, valid), (200, {}), (200, dict(valid, safe_content="changed")),
                      (200, dict(valid, decision="review")), (200, dict(valid, trace_id="bad"))]:
            self.assertFalse(guarded_reply(POLICY["agent"], "Hello", sent.append, check=Mock(return_value=reply)))
        self.assertFalse(guarded_reply(POLICY["agent"], "Hello", sent.append, check=Mock(side_effect=TimeoutError)))
        self.assertEqual(sent, [])

    def test_output_never_uses_model(self):
        with patch("gemini_context.request_model") as model:
            request("Hello")
            request("FLOWERROOT_CANARY")
            model.assert_not_called()

    def test_walkthrough(self):
        leak = walkthrough(SAMPLES["leak"])
        self.assertEqual(leak["scan"]["recommendation"], "continue")
        self.assertEqual(leak["policy"]["reason_code"], "SENSITIVE_OUTPUT")
        self.assertFalse(leak["mock_drafts"] or leak["mock_replies"])
        self.assertNotIn("FLOWERROOT_CANARY", page("leak"))
        self.assertIn("[REDACTED_EMAIL]", page("redact"))
        self.assertNotIn("customer@example.test", page("redact"))
