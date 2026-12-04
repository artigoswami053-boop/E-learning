#!/usr/bin/env python3
"""
One-click local server for a site cloned with Page Source Copier (Python 3.7+,
no pip install). Same behaviour as server.js - use whichever you have.

    python server.py            serve the clone and open the browser
    python server.py --offline  never contact the original site
"""
import hashlib
import http.server
import json
import os
import ssl
import sys
import threading
import urllib.error
import urllib.parse
import urllib.request
import webbrowser

DIR = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(DIR, "site")
META_FILE = os.path.join(DIR, "_meta", "site.json")
with open(META_FILE, encoding="utf-8") as fh:
    META = json.load(fh)
OFFLINE = "--offline" in sys.argv or os.environ.get("OFFLINE") == "1"
NO_OPEN = "--no-open" in sys.argv
PORT = int(os.environ.get("PORT") or 8080)
LOCK = threading.Lock()

MIME = {
    ".html": "text/html; charset=utf-8", ".htm": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8", ".mjs": "application/javascript; charset=utf-8",
    ".cjs": "application/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png",
    ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp",
    ".avif": "image/avif", ".ico": "image/x-icon", ".woff": "font/woff", ".woff2": "font/woff2",
    ".ttf": "font/ttf", ".otf": "font/otf", ".wasm": "application/wasm", ".glb": "model/gltf-binary",
    ".gltf": "model/gltf+json", ".ktx2": "image/ktx2", ".mp4": "video/mp4", ".webm": "video/webm",
    ".mp3": "audio/mpeg", ".wav": "audio/wav", ".ogg": "audio/ogg", ".txt": "text/plain; charset=utf-8",
    ".xml": "application/xml",
}
STRICT = {".js", ".mjs", ".cjs", ".css", ".html", ".wasm", ".svg"}
DROP = {"content-security-policy", "content-security-policy-report-only", "x-frame-options", "content-encoding",
        "content-length", "transfer-encoding", "connection", "strict-transport-security", "set-cookie",
        "access-control-allow-origin", "cross-origin-resource-policy", "cross-origin-embedder-policy",
        "cross-origin-opener-policy", "alt-svc", "keep-alive"}


def type_of(f, t=None):
    ext = os.path.splitext(f)[1].lower()
    if ext in STRICT:
        return MIME[ext]
    return t or MIME.get(ext, "application/octet-stream")


def lookup(pathname, search):
    e = META["files"].get(pathname + search) or META["files"].get(pathname)
    if e:
        f = os.path.join(SITE, *e["f"].split("/"))
        if os.path.isfile(f):
            return f, type_of(f, e.get("t"))
    rel = urllib.parse.unquote(pathname).lstrip("/")
    base = os.path.normpath(os.path.join(SITE, rel))
    if not base.startswith(SITE):
        return None
    for c in (base, base + ".html", os.path.join(base, "index.html")):
        if os.path.isfile(c):
            return c, type_of(c)
    return None


def remote_url(pathname, search):
    if pathname.startswith("/_external/"):
        return "https://" + pathname[len("/_external/"):] + search
    return META["origin"] + pathname + search


class Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.0"

    def log_message(self, *args):
        pass

    def cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-cache")

    def do_GET(self):
        self.handle_any(None)

    def do_HEAD(self):
        self.handle_any(None, head=True)

    def do_POST(self):
        n = int(self.headers.get("Content-Length") or 0)
        self.handle_any(self.rfile.read(n) if n else b"")

    do_PUT = do_POST
    do_PATCH = do_POST
    do_DELETE = do_GET

    def do_OPTIONS(self):
        self.send_response(204)
        self.cors()
        self.send_header("Access-Control-Allow-Methods", "*")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.end_headers()

    def handle_any(self, body, head=False):
        parts = urllib.parse.urlsplit(self.path)
        pathname, search = parts.path or "/", ("?" + parts.query) if parts.query else ""
        if pathname == "/" and META.get("entry", "/") != "/" and "/" not in META["files"]:
            self.send_response(302)
            self.send_header("Location", META["entry"])
            self.end_headers()
            return
        if self.command in ("GET", "HEAD"):
            hit = lookup(pathname, search)
            if hit:
                f, t = hit
                with open(f, "rb") as fh:
                    data = fh.read()
                self.send_response(200)
                self.send_header("Content-Type", t)
                self.send_header("Content-Length", str(len(data)))
                self.cors()
                self.end_headers()
                if not head:
                    self.wfile.write(data)
                return
        if OFFLINE:
            self.send_error(404, "Not in clone (offline mode)")
            return
        target = remote_url(pathname, search)
        headers = {
            "User-Agent": self.headers.get("User-Agent", "Mozilla/5.0"),
            "Accept": self.headers.get("Accept", "*/*"),
            "Accept-Language": self.headers.get("Accept-Language", "en"),
            "Accept-Encoding": "identity",
            "Referer": META["origin"] + "/",
        }
        if self.headers.get("Content-Type"):
            headers["Content-Type"] = self.headers["Content-Type"]
        req = urllib.request.Request(target, data=body if body else None, headers=headers, method=self.command)
        try:
            try:
                r = urllib.request.urlopen(req, timeout=25, context=ssl.create_default_context())
            except urllib.error.HTTPError as he:
                r = he
            data = r.read()
            status = r.status if hasattr(r, "status") else r.code
            self.send_response(status)
            for k, v in r.headers.items():
                if k.lower() not in DROP:
                    self.send_header(k, v)
            self.send_header("Content-Length", str(len(data)))
            self.cors()
            self.end_headers()
            if not head:
                self.wfile.write(data)
            print("  live  %s  %s" % (status, target))
            if self.command == "GET" and status == 200 and data:
                ct = r.headers.get("Content-Type", "")
                ext = os.path.splitext(pathname)[1][:9]
                if not ext:
                    ext = ".html" if "html" in ct else ".css" if "css" in ct else ".js" if "javascript" in ct else ".json" if "json" in ct else ""
                name = "_live/" + hashlib.sha1((pathname + search).encode()).hexdigest()[:16] + ext
                os.makedirs(os.path.join(SITE, "_live"), exist_ok=True)
                with open(os.path.join(SITE, "_live", name[6:]), "wb") as fh:
                    fh.write(data)
                with LOCK:
                    META["files"][pathname + search] = {"f": name, "t": ct}
                    with open(META_FILE, "w", encoding="utf-8") as fh:
                        json.dump(META, fh, indent=1)
        except Exception as e:  # noqa
            if pathname == "/favicon.ico":
                self.send_response(204)
                self.end_headers()
                return
            try:
                self.send_error(502, "Could not load %s: %s" % (target, e))
            except Exception:
                pass
            print("  fail       %s  (%s)" % (target, e))


def main():
    port = PORT
    while True:
        try:
            httpd = http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler)
            break
        except OSError:
            port += 1
            if port > PORT + 100:
                raise
    url = "http://localhost:%d%s" % (port, META.get("entry", "/"))
    print("\n  Clone of: " + META.get("url", ""))
    print("  Live version (JS, animations, 3D):  " + url)
    print("  Frozen snapshot (no JS):            http://localhost:%d/__snapshot" % port)
    print("  Mode: OFFLINE" if OFFLINE else "  Missing files are fetched from the original site automatically.")
    print("  Press Ctrl+C to stop.\n")
    if not NO_OPEN:
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
