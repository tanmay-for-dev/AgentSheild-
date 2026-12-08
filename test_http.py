from unittest.mock import patch
import os
import json
from pathlib import Path
from threading import Thread
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from local import Handler, ThreadingHTTPServer


@patch.dict(os.environ, FLOWERROOT_ANALYZER="rules")
class HTTPTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        cls.base = "http://127.0.0.1:" + str(cls.server.server_port)
        cls.thread = Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()

    def post(self, path, body, kind="application/json"):
        req = Request(self.base + path, body, {"Content-Type": kind})
        try:
            response = urlopen(req, timeout=3)
        except HTTPError as error:
            response = error
        with response:
            return response.status, json.load(response)

    def test_scan_collection(self):
        collection = Path(__file__).with_name("Scanner.postman_collection.json")
        cases = json.loads(collection.read_text(encoding="utf-8"))["item"]
        expected = ["continue", "review", "block", "review", "review", "continue"]
        self.assertEqual(len(cases), len(expected))
        for case, recommendation in zip(cases, expected):
            req = case["request"]
            status, result = self.post(req["url"].removeprefix("{{baseUrl}}"), req["body"]["raw"].encode())
            self.assertEqual((status, result["recommendation"]), (200, recommendation))
            self.assertNotIn("decision", result)

    def test_http_errors(self):
        self.assertEqual(self.post("/v1/scan", b"{}", "text/plain")[0], 415)
        self.assertEqual(self.post("/v1/scan", b"{}")[0], 422)
        self.assertEqual(self.post("/v1/scan", b"x"*16385)[0], 413)

    def test_output_collection(self):
        path = Path(__file__).with_name("OutputGuard.postman_collection.json")
        cases = json.loads(path.read_text(encoding="utf-8"))["item"]
        expected = ["allow", "redact", "block", "review", "block", "block"]
        self.assertEqual(len(cases), len(expected))
        for case, decision in zip(cases, expected):
            req = case["request"]
            status, result = self.post(req["url"].removeprefix("{{baseUrl}}"), req["body"]["raw"].encode())
            self.assertEqual((status, result["decision"]), (200, decision))
            self.assertNotIn("FLOWERROOT_CANARY", json.dumps(result))

    def test_output_errors(self):
        self.assertEqual(self.post("/v1/inspect-output", b"{}", "text/plain")[0], 415)
        self.assertEqual(self.post("/v1/inspect-output", b"{}")[0], 422)
        self.assertEqual(self.post("/v1/inspect-output", b"x"*16385)[0], 413)
