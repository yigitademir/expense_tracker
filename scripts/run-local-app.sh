#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${PORT:-5173}"
LOG_DIR="$ROOT_DIR/.local-app"
LOG_FILE="$LOG_DIR/server.log"

mkdir -p "$LOG_DIR"

CURL_BIN="/usr/bin/curl"
OPEN_BIN="/usr/bin/open"
OSASCRIPT_BIN="/usr/bin/osascript"

resolve_npm() {
  local c
  for c in "$HOME/.nvm/versions/node"/*/bin/npm \
           /opt/homebrew/bin/npm \
           /usr/local/bin/npm \
           /usr/bin/npm; do
    if [ -x "$c" ]; then
      echo "$c"
      return 0
    fi
  done
  if command -v npm >/dev/null 2>&1; then
    command -v npm
    return 0
  fi
  return 1
}

server_is_up() {
  "$CURL_BIN" -fsS "http://127.0.0.1:$PORT" >/dev/null 2>&1
}

open_url() {
  local url="$1"
  if "$OPEN_BIN" "$url" >/dev/null 2>&1; then
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] Opened URL with open: $url" >>"$LOG_FILE"
    return 0
  fi

  if "$OSASCRIPT_BIN" -e "open location \"$url\"" >/dev/null 2>&1; then
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] Opened URL with osascript: $url" >>"$LOG_FILE"
    return 0
  fi

  echo "[$(date '+%Y-%m-%d %H:%M:%S')] ERROR: Could not open URL: $url" >>"$LOG_FILE"
  return 1
}

if server_is_up; then
  open_url "http://127.0.0.1:$PORT" || true
  exit 0
fi

NPM_BIN="$(resolve_npm || true)"
if [ -z "${NPM_BIN:-}" ]; then
  {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] ERROR: npm not found in Finder environment"
    echo "PATH=$PATH"
  } >>"$LOG_FILE"
  exit 1
fi

{
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Starting dev server"
  echo "NPM_BIN=$NPM_BIN"
  echo "PATH=$PATH"
} >>"$LOG_FILE"

cd "$ROOT_DIR"
nohup "$NPM_BIN" run dev -- --host 127.0.0.1 --port "$PORT" >>"$LOG_FILE" 2>&1 &

for _ in {1..30}; do
  if server_is_up; then
    open_url "http://127.0.0.1:$PORT" || true
    exit 0
  fi
  sleep 1
done

{
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] ERROR: Server did not become ready on port $PORT"
} >>"$LOG_FILE"

exit 1
