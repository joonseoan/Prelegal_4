# Prelegal

A platform for drafting common legal agreements from vetted templates.

🚧 **Work in progress.**

## Quick start

Requires Docker. From the repo root:

```bash
./scripts/start-linux.sh     # or start-mac.sh / start-windows.ps1
```

- Frontend: http://localhost:3000 (landing → "Start drafting" → the drafter; sign up to save drafts)
- Backend API: http://localhost:8000 (`/health`, `/auth/*`, `/documents/*`, `/ai/*`)

Stop it with `./scripts/stop-linux.sh` (or the `-mac` / `-windows` variant).

The container builds the frontend and backend into a single image and runs both.
The SQLite database (users, sessions, saved documents) is recreated empty on
every start, so accounts and saved drafts do not survive a restart.

To enable the AI drafting endpoint, copy `.env.example` to `.env` and set
`OPENROUTER_API_KEY` before starting.

## Layout

| Path         | What                                                                    |
| ------------ | ---------------------------------------------------------------------- |
| `frontend/`  | Next.js 16 app — landing at `/`, sign in/up, drafter at `/draft`, history at `/documents` |
| `backend/`   | FastAPI (`uv` project) — health, token auth, per-user documents, AI endpoints |
| `templates/` | Common Paper legal-agreement templates (CC BY 4.0), copied verbatim   |
| `scripts/`   | start/stop scripts per OS, plus the container entrypoint              |
| `catalog.json` | machine-readable index of the templates                             |

## Development

See `CLAUDE.md` for architecture notes and the per-package commands
(`frontend/` uses `npm run verify`; `backend/` is a `uv` project with `pytest`).
