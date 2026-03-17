#!/bin/bash

# Get the directory of the script (Contents/MacOS)
MAC_OS_DIR="$(cd "$(dirname "$0")" && pwd)"
# Project root is 3 levels up from Contents/MacOS
PROJECT_DIR="$(cd "$MAC_OS_DIR/../../.." && pwd)"
PORT=4200

cd "$PROJECT_DIR"

# Check if server is already running
if lsof -i :$PORT -sTCP:LISTEN -t >/dev/null 2>&1; then
  open "http://localhost:$PORT"
  exit 0
fi

# Build if missing
if [ ! -d "dist" ]; then
  npm run build
fi

# Start server in background
npx vite preview --port $PORT &
SERVER_PID=$!

# Wait for server to start
sleep 2

# Open browser
open "http://localhost:$PORT"

# Detach and exit - the background process will keep running
disown $SERVER_PID
exit 0
