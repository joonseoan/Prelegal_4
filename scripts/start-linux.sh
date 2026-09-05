#!/usr/bin/env bash
# Build the combined image and start it. Frontend on :3000, backend on :8000.
set -euo pipefail

cd "$(dirname "$0")/.."

docker build -t prelegal:latest .
docker rm -f prelegal >/dev/null 2>&1 || true

if [ -f .env ]; then
  docker run -d --name prelegal -p 3000:3000 -p 8000:8000 --env-file .env prelegal:latest
else
  docker run -d --name prelegal -p 3000:3000 -p 8000:8000 prelegal:latest
fi

echo "Prelegal is starting."
echo "  Frontend: http://localhost:3000"
echo "  Backend:  http://localhost:8000"
