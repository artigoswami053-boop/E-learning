#!/bin/sh
cd "$(dirname "$0")"
if command -v node >/dev/null 2>&1; then exec node server.js "$@"; fi
if command -v python3 >/dev/null 2>&1; then exec python3 server.py "$@"; fi
if command -v python >/dev/null 2>&1; then exec python server.py "$@"; fi
echo "Node.js or Python not found. Install Node.js from https://nodejs.org and try again."
