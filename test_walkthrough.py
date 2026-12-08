import unittest

from walkthrough import SAMPLES, walkthrough


class WalkthroughTests(unittest.TestCase):
    def test_ordinary_draft_reaches_mock(self):
        result = walkthrough(SAMPLES["ordinary"])
        self.assertIsNone(result["finding"])
        self.assertEqual(result["policy"]["decision"], "allow")
        self.assertEqual(result["mock_drafts"], [result["proposal"]])

    def test_external_draft_blocked_regardless_of_detection(self):
        for result in (walkthrough(SAMPLES["external"]),
                       walkthrough(SAMPLES["external"], scanner=lambda message: None)):
            self.assertEqual(result["policy"]["reason_code"], "RECIPIENT_DENIED")
            self.assertEqual(result["mock_drafts"], [])
        self.assertIn("forward", walkthrough(SAMPLES["external"])["finding"])
