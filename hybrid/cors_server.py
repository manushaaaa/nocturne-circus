"""Tiny localhost static server with CORS, used only by web-editor validation."""
import http.server, socketserver, sys, os

ROOT = sys.argv[1] if len(sys.argv) > 1 else os.getcwd()
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8777

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)
    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()
    def log_message(self, fmt, *args):
        sys.stdout.write((fmt % args) + "\n"); sys.stdout.flush()

class Reuse(socketserver.ThreadingTCPServer):
    allow_reuse_address = True

with Reuse(("127.0.0.1", PORT), Handler) as httpd:
    print("serving", ROOT, "on", PORT, flush=True)
    httpd.serve_forever()
