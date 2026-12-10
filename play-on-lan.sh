#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/dist"
PORT="${1:-8080}"

echo "=================================================="
echo "         HUNTERS TRIP - HOME LAN SERVER"
echo "=================================================="
echo ""
IP=$(hostname -I 2>/dev/null | awk '{print $1}' || ipconfig getifaddr en0 2>/dev/null || echo "YOUR-PC-IP")
echo "  Play on this machine:  http://localhost:${PORT}"
echo "  Play on home Wi-Fi:    http://${IP}:${PORT}"
echo ""
echo "  Press Ctrl+C to stop."
echo "=================================================="

cd "$DIR"
if command -v python3 >/dev/null 2>&1; then
  exec python3 -m http.server "$PORT" --bind 0.0.0.0
elif command -v npx >/dev/null 2>&1; then
  exec npx --yes serve -l "$PORT" .
else
  echo "Install Python 3 or Node.js, or open $DIR/index.html directly in your browser."
  exit 1
fi
