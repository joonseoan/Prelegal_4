#!/bin/bash
# Run the FastAPI backend (:8000) and the Next.js server (:3000) side by side.
# If either exits, stop the other and exit too.

cd /app/backend
.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000 &
backend_pid=$!

cd /app/frontend
node server.js &
frontend_pid=$!

trap 'kill "$backend_pid" "$frontend_pid" 2>/dev/null' TERM INT

wait -n
exit_code=$?
kill "$backend_pid" "$frontend_pid" 2>/dev/null
exit "$exit_code"
