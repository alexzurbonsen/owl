"""Local UI preview server. Does not mock Thunderbird; browser tests supply mocks."""
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from constants import EXTENSION, EXTENSION_MANIFEST

csp = json.loads(EXTENSION_MANIFEST.read_text())["content_security_policy"]

class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Content-Security-Policy", csp)
        super().end_headers()

ThreadingHTTPServer(("127.0.0.1", 8765), partial(Handler, directory=str(EXTENSION))).serve_forever()
