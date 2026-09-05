# syntax=docker/dockerfile:1

# ---------- frontend build ----------
FROM node:20-slim AS web
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---------- runtime (backend + frontend in one image) ----------
FROM python:3.12-slim AS runtime

# uv for the backend; a bare node binary for the Next standalone server.
# libatomic1 is not in python:3.12-slim but the arm64 node binary links it
# (harmless no-op on amd64).
RUN apt-get update \
    && apt-get install -y --no-install-recommends libatomic1 \
    && rm -rf /var/lib/apt/lists/*
COPY --from=ghcr.io/astral-sh/uv:0.12.10 /uv /uvx /bin/
COPY --from=node:20-slim /usr/local/bin/node /usr/local/bin/node

ENV UV_PROJECT_ENVIRONMENT=/app/backend/.venv \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    PRELEGAL_DB_PATH=/tmp/prelegal.db

WORKDIR /app/backend
COPY backend/pyproject.toml ./
RUN uv sync --no-dev
COPY backend/ ./

WORKDIR /app
COPY --from=web /app/frontend/.next/standalone ./frontend/
COPY --from=web /app/frontend/.next/static ./frontend/.next/static
COPY --from=web /app/frontend/public ./frontend/public
COPY scripts/docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh

EXPOSE 3000 8000
CMD ["/app/docker-entrypoint.sh"]
