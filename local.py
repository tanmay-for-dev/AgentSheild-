from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from urllib.parse import parse_qs, urlsplit
from engine import handle
from scanner import LIMIT, scan_request
from walkthrough import SAMPLES, page


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, data):
        raw = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        route = urlsplit(self.path)
        if route.path == "/how-it-works":
            sample = parse_qs(route.query).get("sample", ["ordinary"])[0]
            if sample not in SAMPLES:
                return self.reply(400, {"error": "Unknown sample"})
            raw = page(sample).encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
            return
        if self.path == "/health":
            return self.reply(200, {"status": "ok"})
        self.reply(404, {"error": "Use POST /v1/scan or /v1/authorize"})

    def do_POST(self):
        if self.path not in ("/v1/authorize", "/v1/scan"):
            return self.reply(404, {"error": "Unknown path"})
        if self.headers.get_content_type() != "application/json":
            return self.reply(415, {"error": "Use application/json"})
        try:
            size = int(self.headers.get("Content-Length", "-1"))
        except ValueError:
            size = -1
        if size > LIMIT and self.path == "/v1/scan":
            return self.reply(413, {"error": "INPUT_TOO_LARGE", "recommendation": "block"})
        raw = self.rfile.read(size) if 0 <= size <= LIMIT else b""
        evaluate = scan_request if self.path == "/v1/scan" else handle
        self.reply(*evaluate(raw))


def serve():
    with ThreadingHTTPServer(("127.0.0.1", 8765), Handler) as server:
        print("FlowerRoot is listening on http://127.0.0.1:8765/health", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    serve()
