# Stop and remove the running container (no-op if it isn't there).
$ErrorActionPreference = "SilentlyContinue"

docker rm -f prelegal | Out-Null
Write-Host "Prelegal stopped."
