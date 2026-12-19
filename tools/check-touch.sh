#!/bin/sh
# Run against the local production build and the installed Leuven map.
set -eu
cd "$(dirname "$0")/.."
export HOST=127.0.0.1 PORT="${PORT:-8797}" NODE_ENV=production DISABLE_ADAPTERS=. DATA_DIR=shots/touch-server
out=shots/touch-regression
mkdir -p "$out" "$DATA_DIR"
node --import tsx server/src/main.ts > "$out/server.log" 2>&1 &
server=$!
stop_server() {
  kill -TERM "$server" 2>/dev/null || true
  wait "$server" 2>/dev/null || true
}
trap stop_server EXIT
url="http://$HOST:$PORT"
attempt=0
# Don't silently test an unrelated local server on an occupied port.
until grep -Fq "server on http://localhost:$PORT" "$out/server.log" && curl -fs "$url/api/health" >/dev/null; do
  attempt=$((attempt + 1))
  if [ "$attempt" -ge 30 ] || ! kill -0 "$server" 2>/dev/null; then
    cat "$out/server.log"
    exit 1
  fi
  sleep 1
done
node cities/leuven/bake/verify-street-shaders.mjs "$url" "$out/shaders"
node cities/leuven/bake/verify-phone-buttons.mjs "$url"
node cities/leuven/bake/verify-touch-regression.mjs "$url" "$out"
