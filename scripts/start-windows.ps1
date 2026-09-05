# Build the combined image and start it. Frontend on :3000, backend on :8000.
$ErrorActionPreference = "Stop"

Set-Location (Join-Path $PSScriptRoot "..")

docker build -t prelegal:latest .
docker rm -f prelegal 2>$null | Out-Null

if (Test-Path .env) {
    docker run -d --name prelegal -p 3000:3000 -p 8000:8000 --env-file .env prelegal:latest
} else {
    docker run -d --name prelegal -p 3000:3000 -p 8000:8000 prelegal:latest
}

Write-Host "Prelegal is starting."
Write-Host "  Frontend: http://localhost:3000"
Write-Host "  Backend:  http://localhost:8000"
