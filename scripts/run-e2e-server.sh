#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
node dist/src/main.js >/tmp/kh-e2e-server.log 2>&1 &
SPID=$!
cleanup() {
  kill "$SPID" 2>/dev/null || true
  wait "$SPID" 2>/dev/null || true
}
trap cleanup EXIT
connected=0
for _ in $(seq 1 200); do
  if node -e "require('net').connect(4000,'127.0.0.1',()=>process.exit(0)).on('error',()=>process.exit(1))" 2>/dev/null; then
    connected=1
    break
  fi
  sleep 0.3
done
if [ "$connected" != "1" ]; then
  echo "Server did not listen on port 4000" >&2
  exit 1
fi
npm run test:e2e
