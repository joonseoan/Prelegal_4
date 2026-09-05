# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

This is a SaaS platform to allow users to draft legal agreements based on templates in the templates directory.  **Work in progress** (see `README.md`).

The user can carry out AI chat in order to establish what document they want and how to fill in the fields.

The available documents are covered in the catalog.json file in the project root, included here:


- **`templates/` + `catalog.json`** — a curated dataset of Common Paper legal-agreement templates in Markdown, copied **verbatim**. Everything in `templates/` is CC BY 4.0 (`templates/LICENSE.txt`). `catalog.json` is the machine-readable index: `name`, `description`, `filename`, and source repo/URL per entry. The app's document content is derived from these files, not re-authored.

@catalog.json
@templates/

- **`frontend/`** — a Next.js 16 (App Router, TypeScript) app: an icon splash at `/` and the **Mutual NDA drafter** at `/draft`. Still client-only; the one network call is a `/health` ping to the backend.
- **`backend/`** — a FastAPI (`uv`) service on `:8000`: `/health`, `/auth/signup`, `/auth/signin` (SQLite, recreated on every start), and `/ai/extract`. See **Implementation status** at the end.

Work tracks in Jira project **PL** (`https://joonseoan180.atlassian.net`). Branch from `main`, open a PR, and put the ticket id (e.g. `PL-3`) in the branch name and PR body.

## Development process

When instructed to build a feature:
1. Use your Atlassian tools to read the feature instructions from Jira
2. Develop the feature - do not skip any step from the feature-dev 7 step process
3. Thoroughly test the feature with unit tests and integration tests and fix any issues
4. Submit a PR using your github tools


## Commands

### Frontend — run from `frontend/`

```bash
npm install
npm run dev            # dev server at http://localhost:3000
npm run verify         # lint + typecheck + test:run + build — run before every push
```

Individual steps:

```bash
npm run lint           # eslint (next/core-web-vitals + next/typescript)
npm run typecheck      # tsc --noEmit
npm run build          # next build (also runs the TS check + static prerender)
npm run test           # vitest, watch mode
npm run test:run       # vitest, single run
npm run test:coverage  # vitest run --coverage (text report for lib/ + components/)
```

Run one test:

```bash
npx vitest run components/RichText.test.tsx          # one file
npx vitest run -t "resolves camelCase tokens"        # by test name (substring)
npx vitest components/Blank.test.tsx                  # watch a single file
```

### Backend — run from `backend/`

```bash
uv sync                              # install deps (requires uv)
uv run uvicorn app.main:app          # dev server at http://localhost:8000
uv run pytest                        # tests
```

### Whole stack — Docker (from the repo root)

```bash
scripts/start-linux.sh   # build the image + run it — frontend :3000, backend :8000
scripts/stop-linux.sh    # stop + remove the container
```

## AI design

When writing code to make calls to LLMs ans then if the tokens are available, try to use your Cerebras skill to use LiteLLM via OpenRouter to the `openrouter/openai/gpt-oss-120b` model with Cerebras as the inference provider. Please ignore Cerebras if the token run out, and then it can't be implemented with the token shortage. You should use Structured Outputs so that you can interpret the results and populate fields in the legal document.

There is an OPENROUTER_API_KEY in the .env file in the project root.


## Technical design

The entire project should be packaged into a Docker container.  

## Backend architecture
The backend should be in backend/ and be a uv project, using FastAPI.  
The database should use SQLLite and be created from scratch each time the Docker container is brought up, allowing for a users table with sign up and sign in.  

There should be scripts in scripts/ for:  
```bash
# Mac
scripts/start-mac.sh    # Start
scripts/stop-mac.sh     # Stop

# Linux
scripts/start-linux.sh
scripts/stop-linux.sh

# Windows
scripts/start-windows.ps1
scripts/stop-windows.ps1
```
Backend available at http://localhost:8000

## Frontend architecture

The drafter is one client route (`app/draft/page.tsx`); `app/page.tsx` is a small icon splash that links to it and pings `/health`. Understanding the drafter means reading `app/draft/page.tsx`, `components/ChatConsole.tsx`, `lib/api.ts`, `lib/nda.ts`, `lib/standardTerms.ts`, `components/RichText.tsx`, and `app/globals.css` together.

**State & data flow.** `app/draft/page.tsx` (`"use client"`) holds the whole document in one `NdaData` object via `useState`. `ChatConsole` runs the conversation: each user message is POSTed with the running transcript + current `NdaData` to `POST /ai/chat` (`lib/api.ts` `postChat`), and the reply `{reply, nda}` is applied via `onNdaChange(next)`; the page passes that to `Instrument`, which re-renders the live document. Routes are `/` (splash) and `/draft`; nothing is persisted.

**The document = Cover Page + Standard Terms.**
- The **Cover Page** is the fill-in-the-blank part, modeled by `NdaData` in `lib/nda.ts` (`createEmptyNda()` for defaults; helpers `formatEffectiveDate`, `formatYears`, `coverPageMndaTerm`, `coverPageConfTerm`, `standardTermsValues`).
- The **Standard Terms** are 11 fixed clauses in `lib/standardTerms.ts`, text **verbatim** from `templates/mutual-nda.md`. `STANDARD_TERMS_ATTRIBUTION` (the Common Paper CC BY 4.0 credit) is rendered on every document and must stay.
- Six variables — `purpose`, `effective`, `mndaTerm`, `confTerm`, `law`, `juris` — flow from the form into both the Cover Page and the clauses via `standardTermsValues(data)`.

**Clause markup (render-only), parsed by `components/RichText.tsx`.** Clause bodies carry `{{token}}` for the six variables (camelCase names like `{{mndaTerm}}`) and `**bold**` for defined terms. `renderRichText(text, values)` splits on a single regex and maps segments to `<Blank>` / `<strong>` / text. If you add a token, update the `SEGMENT` regex, `StandardTermsToken`, `standardTermsValues`, and `TOKEN_PROMPT`.

**`components/Blank.tsx`** renders one Cover Page value. Empty or whitespace → the `[prompt]` on a tinted highlight (`.ph.is-empty`; the brackets come from CSS `::before/::after`); filled → plain ink with a brief `.flash` transition.

**Download = print.** "Download PDF" calls `window.print()`. `app/globals.css` `@media print` hides the app chrome (`.bar`, `.console`) and lays out only `.sheet` with page margins.

**Styling** is hand-written CSS in `app/globals.css`, not Tailwind (the Tailwind deps are installed but the app uses semantic class names). Design tokens (`--paper`, `--ink`, `--seal`, `--font-*`, …) are defined three times — bare `:root` (light), `@media (prefers-color-scheme: dark)` guarded with `:root:not([data-theme="light"])`, and `:root[data-theme="dark"]` — so style components through the tokens, never inside a media/`[data-theme]` block. The fixed brand palette (`--accent-yellow`, `--blue`, `--purple`, `--navy`, `--gray-text`) is the one exception: a single `:root` definition, since it does not vary by theme. `color-scheme` and `scrollbar-width`/`scrollbar-color` are set so native scrollbars and controls match the theme in every browser.

**Layout.** Desktop is a fixed-height flex shell: `.workspace` is a grid whose two columns (`.console` form, `.sheet-frame` document) scroll **independently**. At `≤900px` and under `@media print` this reverts to a single normal page scroll. Fonts load via `next/font` in `app/layout.tsx` and are exposed as the `--font-newsreader` / `--font-plex-sans` / `--font-plex-mono` CSS variables.


## Color Scheme
- Accent Yellow: `#ecad0a`
- Blue Primary: `#209dd7`
- Purple Secondary: `#753991` (submit buttons)
- Dark Navy: `#032147` (headings)
- Gray Text: `#888888`

## Conventions & gotchas

- **Verbatim templates.** Do not paraphrase Standard Terms text or drop the CC BY 4.0 attribution. New Common Paper templates are added the same structured way (clause array + `RichText` tokens).
- **`.gitignore` hides `frontend/lib/`.** The root `.gitignore` Python packaging block (`lib/`, `lib64/`, `build/`, `dist/`) matches by basename at any depth. `frontend/lib/` is re-included with `!frontend/lib/` right after the Node section — keep that negation, and confirm `git status` shows new `frontend/lib/*` files before committing.
- **Node 20 pins.** Tests use `jsdom@^26` and `@testing-library/jest-dom@^6`; newer majors require Node 22. `vitest.config.mts` maps `@/*` to the `frontend/` root and runs in jsdom.
- **`next.config.ts`** pins `turbopack.root` to `frontend/` so lockfiles in parent directories are ignored, and sets `output: "standalone"` + `outputFileTracingRoot` for the Docker image.
- Tests live next to the file under test as `*.test.ts` / `*.test.tsx`.
- **`backend/uv.lock` is not committed.** The image runs `uv sync` at build time. Regenerate/commit a lock once `uv` is available locally.
- **The backend wipes its SQLite DB on every startup** (`backend/app/db.py`). Do not run it with `--workers > 1` or `--reload` without rethinking that.
- **`NdaModel` in `backend/app/ai.py` mirrors `NdaData` in `frontend/lib/nda.ts` field-for-field** (camelCase). Add a Cover Page field in one place → add it in both, or `/ai/chat` will drop it.

---

## Implementation status

### PL-4 — V1 foundation (merged)

Scaffolding only; the NDA drafter's behaviour is unchanged (its code moved from `/` to `/draft` verbatim). Auth and AI are wired but **not enforced or surfaced** in the UI.

**Backend** `backend/` — FastAPI, `uv` project (`app/main.py` factory + lifespan).

- `GET /health` → `{"status":"ok"}`. CORS allows the splash origin (`PRELEGAL_CORS_ORIGINS`, default `http://localhost:3000`).
- `POST /auth/signup` (201 / 409) and `POST /auth/signin` (200 / 401) — `{email, password}`, min-8 password, email lower-cased. PBKDF2-HMAC-SHA256 hashing in `app/security.py` (stdlib only). No session/token layer; the frontend never calls these.
- `POST /ai/extract` — `{text}` → `ExtractedNda` (fields mirror `NdaData`). LiteLLM → OpenRouter → `openrouter/openai/gpt-oss-120b` on Cerebras, Structured Outputs, per `.claude/skills/cerebras/SKILL.md` (`provider.only=["cerebras"]`, `max_tokens`). `500` if `OPENROUTER_API_KEY` is unset, `502` on upstream failure (raw errors are logged, not returned). Not called by the frontend.
- SQLite via stdlib `sqlite3` (`app/db.py`); `PRELEGAL_DB_PATH` env, default `/tmp/prelegal.db`; dropped + recreated on startup.
- `pytest` suite under `backend/tests/` (auth + AI with `completion` monkeypatched).

**Frontend** — `app/page.tsx` is the icon splash at `/` (SVG mark, "Enter Prelegal" → `/draft`, a `/health` status badge). The drafter is `app/draft/page.tsx`. API base is `NEXT_PUBLIC_API_BASE_URL` (build-time only; default `http://localhost:8000`).

**Packaging** — one multi-stage `Dockerfile` (Node builds the standalone bundle; `python:3.12-slim` runtime + `uv` + a copied `node` binary; `libatomic1` added for arm64). `scripts/docker-entrypoint.sh` runs uvicorn (:8000) and `node server.js` (:3000) together. `scripts/{start,stop}-{linux,mac,windows}` build the image and run/remove the container.

### PL-5 — AI chat drafting (merged)

The question-series form is gone. `components/ChatConsole.tsx` is the left pane: a static opening question, then each user message goes to `POST /ai/chat` with the running transcript + current `NdaData`. The model returns `{reply, nda}`; the page swaps in the new `nda` and `Instrument` re-renders. Non-streaming, nothing persisted.

- `POST /ai/chat` (`backend/app/ai.py`) — `{messages[], nda}` → `{reply, nda}` via Structured Outputs; `NdaModel` mirrors `NdaData`. `_complete()` tries Cerebras (`provider.only`) and retries once **without** the pin on failure; `/ai/extract` uses it too. `500` without `OPENROUTER_API_KEY`, `502` on failure.
- `components/DraftingForm.tsx` removed. `lib/api.ts` holds `API_BASE` (shared with the splash) + `postChat`.

**Not done yet** — auth enforcement; streaming chat replies; a committed `uv.lock`; runtime-configurable API base.
