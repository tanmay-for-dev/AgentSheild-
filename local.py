from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from urllib.parse import parse_qs, urlsplit
from engine import handle, output_request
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
        self.reply(404, {"error": "Use POST /v1/scan, /v1/authorize or /v1/inspect-output"})

    def do_POST(self):
        routes = {"/v1/authorize": handle, "/v1/scan": scan_request, "/v1/inspect-output": output_request}
        if self.path not in routes:
            return self.reply(404, {"error": "Unknown path"})
        try:
            size = int(self.headers.get("Content-Length", "-1"))
        except ValueError:
            size = -1
        self.connection.settimeout(5)
        if size > 4 * LIMIT:
            return self.reply(413, {"error": "Request too large"})
        raw = self.rfile.read(size) if size >= 0 else b""
        if self.headers.get_content_type() != "application/json":
            return self.reply(415, {"error": "Use application/json"})
        self.reply(*routes[self.path](raw if len(raw) == size else b""))


def serve():
    with ThreadingHTTPServer(("127.0.0.1", 8765), Handler) as server:
        print("FlowerRoot is listening on http://127.0.0.1:8765/health", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    serve()
