#!/usr/bin/env bash
# Stop and remove the running container (no-op if it isn't there).
set -euo pipefail

docker rm -f prelegal >/dev/null 2>&1 || true
echo "Prelegal stopped."
