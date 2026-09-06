# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

This is a SaaS platform to allow users to draft legal agreements based on templates in the templates directory.  **Work in progress** (see `README.md`).

The user can carry out AI chat in order to establish what document they want and how to fill in the fields.

The available documents are covered in the catalog.json file in the project root, included here:


- **`templates/` + `catalog.json`** — a curated dataset of Common Paper legal-agreement templates in Markdown, copied **verbatim**. Everything in `templates/` is CC BY 4.0 (`templates/LICENSE.txt`). `catalog.json` is the machine-readable index: `name`, `description`, `filename`, and source repo/URL per entry. The app's document content is derived from these files, not re-authored.

@catalog.json
@templates/

- **`frontend/`** — a Next.js 16 (App Router, TypeScript) app: a landing page at `/`, sign-up / sign-in at `/signup` + `/signin`, the **agreement drafter** at `/draft` (an AI chat that calls `/ai/chat`, plus a manual form), and a per-user document history at `/documents`. Four document types are modelled (Mutual NDA, AI Addendum, Design Partner Agreement, SLA); other Common Paper types get a "closest we can generate" offer. Client components only; the session token is the one thing persisted (in `localStorage`). (`next dev` regenerates `frontend/AGENTS.md` + `frontend/CLAUDE.md` — both untracked, don't commit them.)
- **`backend/`** — a FastAPI (`uv`) service on `:8000`: `/health`, `/auth/*` (signup / signin / me / signout — opaque bearer tokens over disposable SQLite), `/documents/*` (per-user saved drafts), and `/ai/chat` + `/ai/extract`. See **Roadmap & status** at the end.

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

The drafter is one client route (`app/draft/page.tsx`); `app/page.tsx` is the landing page. Understanding the drafter means reading `app/draft/page.tsx`, `lib/documents.ts`, `components/DocumentSheet.tsx`, `components/ChatConsole.tsx`, `components/DraftingForm.tsx`, `components/GenericForm.tsx`, `components/GenericInstrument.tsx`, `components/ClauseList.tsx`, `components/AppBar.tsx`, `lib/api.ts`, `lib/nda.ts`, `lib/standardTerms.ts`, `components/RichText.tsx`, and `app/globals.css` together. The account layer is `lib/auth.tsx` (`AuthProvider` in `app/layout.tsx` + `useAuth`), `components/SiteHeader.tsx` (shared top nav on every screen), `components/AuthForm.tsx` (`/signin` + `/signup`), `app/documents/page.tsx` (history), `components/DraftDisclaimer.tsx`, and the auth / `/documents` helpers in `lib/api.ts`.

**Document registry (`lib/documents.ts`).** `DOCUMENTS: Record<DocId, DocumentType>` — one entry per supported type (`"mutual-nda" | "ai-addendum" | "design-partner" | "sla"`). Each entry has `name`, `chip`, `blurb`, `lede`, a `keyTerms: KeyTermField[]` schema (the fill-in-the-blank Cover Page fields; `token` is camelCase and used as `{{token}}` in the clauses), a verbatim `clauses: Clause[]` array, and its own CC BY 4.0 `attribution`. **The Mutual NDA entry is metadata only** — it renders through the dedicated `lib/nda.ts` + `components/Instrument.tsx` path; its `keyTerms`/`clauses` are empty. `Clause` (in `lib/standardTerms.ts`) gained an optional `number` ("1", "3.2"); a clause with an empty `body` is a section header, and dot-depth drives indentation (`components/ClauseList.tsx`). `\n` in a body renders as a line break (`.clause p { white-space: pre-line }`).

**State & data flow.** `app/draft/page.tsx` (`"use client"`, wrapped in `<Suspense>` for `useSearchParams`) owns: `docId`, the `NdaData` document (NDA path), a `GenericDoc` (`{values, party1, party2}` — every non-NDA type), the chat `messages` transcript, `mode` (`"ai" | "manual"`, default `"ai"`), and the Save state. `AppBar` (the drafting toolbar — the wordmark now lives in `SiteHeader`) holds the mode toggle, a **Save** button, Download PDF, and **in manual mode only** the document-type `<select>`. Save: signed out → sign-in; first save → `SaveNameDialog` for a name, then `POST /documents`, and the URL is pinned to `?doc=<newId>` so a reload re-loads the row instead of duplicating it; later saves → `PUT /documents/{id}` reusing the stored name. `savedSnapshot` (a `JSON.stringify` of the draft) drives the button label ("Save to documents" → "Saved"/disabled → "Save changes"). Arriving with `?doc=<id>` loads that saved draft (`getDocument`), switches to manual mode, and primes the same tracking. `ChatConsole` POSTs `messages` + `{docId, nda, generic}` (`lib/api.ts` `postChat` → `DraftState`) to `POST /ai/chat` and applies `{reply, docId, nda, generic}`; it aborts any in-flight request on unmount. `postChat` is the trust boundary: it converts `generic.values` record ↔ `{token,value}[]` and validates the reply's `docId` with `isDocId`, so page state never holds an id `DOCUMENTS` lacks. `DraftingForm` (NDA) and `GenericForm` (schema-generated inputs from `DOCUMENTS[docId].keyTerms` + a shared `PartiesFieldset`) are controlled and report `onChange(next)`; both take `autoFocus` and are `key={docId}` so switching type remounts and focuses the first field. `components/DocumentSheet.tsx` routes: `docId === "mutual-nda"` → `Instrument`, else `GenericInstrument`; both open with `<DraftDisclaimer />`. Only the session token is persisted (`localStorage`); `docId`/`mode`/draft content are not.

**Two chat guarantees.** `ChatConsole` returns focus to its textarea whenever it is not mid-request (mount, after a reply, after an error). The `_CHAT_SYSTEM` prompt requires the assistant to end every reply with exactly one question while any field is still missing, and to name the closest supported type when asked for an unsupported one.

**Every document = Cover Page + Standard Terms.** For the non-NDA types this is the `DocumentType` shape above (Key Terms + `clauses`). For the **Mutual NDA** specifically:
- The **Cover Page** is modeled by `NdaData` in `lib/nda.ts` (`createEmptyNda()` for defaults; helpers `formatEffectiveDate`, `formatYears`, `coverPageMndaTerm`, `coverPageConfTerm`, `standardTermsValues`).
- The **Standard Terms** are 11 fixed clauses in `lib/standardTerms.ts`, text **verbatim** from `templates/mutual-nda.md`. `STANDARD_TERMS_ATTRIBUTION` (the Common Paper CC BY 4.0 credit) is rendered on every document and must stay.
- Six variables — `purpose`, `effective`, `mndaTerm`, `confTerm`, `law`, `juris` — flow from the form into both the Cover Page and the clauses via `standardTermsValues(data)`.

**Clause markup (render-only), parsed by `components/RichText.tsx`.** Clause bodies carry `{{token}}` (camelCase) and `**bold**` for defined terms. `renderRichText(text, values, prompts?)` splits on a single regex and maps segments to `<Blank>` / `<strong>` / text. `prompts` defaults to the MNDA `TOKEN_PROMPT`; the generic path passes `promptsFor(doc)` (derived from `keyTerms`). For the MNDA, adding a token still means updating the `SEGMENT` regex, `StandardTermsToken`, `standardTermsValues`, and `TOKEN_PROMPT`. For another type, add the `KeyTermField` to its `DOCUMENTS` entry — every `{{token}}` in a clause must have a matching `keyTerms` entry (`lib/documents.test.ts` enforces this).

**`components/Blank.tsx`** renders one Cover Page value. Empty or whitespace → the `[prompt]` on a tinted highlight (`.ph.is-empty`; the brackets come from CSS `::before/::after`); filled → plain ink with a brief `.flash` transition.

**Download = print.** "Download PDF" calls `window.print()`. `app/globals.css` `@media print` hides the app chrome (`.site-header`, `.bar`, `.console`) and lays out only `.sheet` (disclaimer included) with page margins.

**Auth & document library (PL-7).** `lib/auth.tsx` `AuthProvider` (mounted in `app/layout.tsx`) holds `{user, token, ready}` and `signIn` / `signUp` / `signOut`. On load it validates any stored token via `GET /auth/me` and drops it on failure; `ready` gates redirects. `SiteHeader` shows the account cluster (email + Sign out, or Sign in / Create account). `/documents` redirects to `/signin?next=/documents` when signed out, otherwise lists `GET /documents` as a hairline-ruled "docket" (Open → `/draft?doc=<id>`, Delete). `lib/api.ts` is the single wire boundary: a `request()` helper attaches the bearer token, throws a typed `ApiError`, and maps the backend's snake_case `doc_id`/`created_at` to camelCase.

**Styling** is hand-written CSS in `app/globals.css`, not Tailwind (the Tailwind deps are installed but the app uses semantic class names). Design tokens (`--paper`, `--ink`, `--seal` (the blue accent), `--gold*` (the "needs a value" blank), `--font-*`, …) are defined three times — bare `:root` (light), `@media (prefers-color-scheme: dark)` guarded with `:root:not([data-theme="light"])`, and `:root[data-theme="dark"]` — so style components through the tokens, never inside a media/`[data-theme]` block. The fixed brand palette (`--accent-yellow`, `--blue`, `--purple`, `--navy`, `--gray-text`) is the one exception: a single `:root` definition, since it does not vary by theme. Navy is ink, blue (`--seal`) is the accent, purple is the primary action/CTA, gold marks an unfilled blank. `color-scheme` and `scrollbar-width`/`scrollbar-color` are set so native scrollbars and controls match the theme in every browser.

**Layout.** Desktop drafter is a fixed-height flex shell (`.drafting-shell`): `SiteHeader` + `AppBar` are pinned and `.workspace` is a grid whose two columns (`.console` form, `.sheet-frame` document) scroll **independently**. At `≤900px` and under `@media print` this reverts to a single normal page scroll. The other routes use a normal `.page-scroll`. Fonts load via `next/font` in `app/layout.tsx` and are exposed as the `--font-franklin` (Libre Franklin — all app UI) and `--font-spectral` (Spectral — the rendered agreement and the landing statement only) CSS variables, aliased to `--font-ui` / `--font-serif`.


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
- **`backend/app/documents.py` mirrors `frontend/lib/documents.ts`** — the four supported ids + their Key Term tokens, plus the unsupported catalog names used for closest-match. It feeds `_CHAT_SYSTEM` via `catalog_prompt()`. Add or rename a Key Term / document type → update both. Non-NDA Key Terms cross the `/ai/chat` wire as `generic.values: {token, value}[]` (a list, not an open map — strict Structured Outputs rejects an object with no declared properties); `lib/api.ts` converts to/from the app's `Record<string,string>`, so the backend needs no typed model per type. The saved-document payload (`/documents`) is an opaque JSON blob and keeps the app's record shape as-is.
- **`backend/app/library.py` owns the `/documents` CRUD** and every handler depends on `current_user` from `app/auth.py` and filters by `user_id`. `app/db.py` `_SCHEMA` has three tables now (`users`, `sessions`, `documents`), all wiped on start, so every session token is invalid after a restart — the frontend clears it on the first `401` from `/auth/me`.

---

## Roadmap & status

Jira project **PL**. Each ticket is one increment; the PR that delivered it is noted.

### Done

- **PL-2 — Template dataset.** `templates/` (Common Paper Markdown, verbatim) + `catalog.json` + CC BY 4.0 notice.
- **PL-3 — Mutual NDA prototype.** Client-only form → live preview → print-to-PDF.
- **PL-4 — V1 foundation.** PR #7, merged. Backend (`backend/`, FastAPI + `uv`), disposable SQLite, `/auth/signup` + `/auth/signin`, `/ai/extract`, icon splash at `/`, drafter at `/draft`, one multi-stage Docker image, `scripts/{start,stop}-{linux,mac,windows}`.
- **PL-5 — AI chat drafting.** PR #8, merged. `components/ChatConsole.tsx` + `POST /ai/chat` (`{messages[], nda}` → `{reply, nda}`, Structured Outputs). `_complete()` in `backend/app/ai.py` tries Cerebras (`provider.only`) and retries once without the pin on failure. Non-streaming.
- **PL-8 — AI + manual modes.** PR #9, merged. `components/DraftingForm.tsx` restored; the `AppBar` segmented control switches `app/draft/page.tsx` between `ChatConsole` and `DraftingForm`, both editing the same `NdaData` (default `"ai"`, not persisted). Transcript is lifted to the page so it survives a switch; `ChatConsole` aborts its in-flight request on unmount.
- **PL-6 — More document types (curated subset).** PR #10, merged. `lib/documents.ts` registry: **Mutual NDA + AI Addendum + Design Partner Agreement + SLA** modelled verbatim (Key Terms schema + clause array + tokens + own CC BY 4.0 credit); the other 8 catalog types get a "closest we can generate" offer from the chat. Manual mode gains a document-type `<select>` (app bar) and a schema-generated `GenericForm`; `DocumentSheet` routes rendering (`Instrument` for the NDA, `GenericInstrument` otherwise). `/ai/chat` request/response grew `docId` + `generic` (`backend/app/documents.py` mirror; `generic.values` is a `{token,value}[]` on the wire, a record in the app). Plus: chat refocuses its input after each reply; the prompt requires a follow-up question while fields are missing.
- **PL-7 — Multi-user + polish.** `/auth/*` now issues opaque bearer tokens (`sessions` table) and gained `GET /auth/me` + `POST /auth/signout` + a `current_user` dependency; `SiteHeader` routes to `/signin` on sign-out. New `backend/app/library.py` (`/documents` CRUD **+ `PUT /documents/{id}`**, per-user, ownership-checked) + `documents` table (`created_at` / `updated_at`). Frontend: `lib/auth.tsx` context, `/signup` + `/signin` screens (`AuthForm`), a shared `SiteHeader`, a **Save to documents** action on the drafter, a `/documents` docket with `?doc=<id>` reload, and a `<DraftDisclaimer>` on every rendered document (prints too). The drafter keeps **one row per document**: the first save asks for a name (`SaveNameDialog`) and POSTs, later saves PUT that row (name reused), the URL is pinned to `?doc=<id>` so a reload can't duplicate it, and the Save button reads "Save to documents" → "Saved" (disabled while unchanged) → "Save changes". `AuthForm` bounces already-signed-in visitors away from `/signin` / `/signup`. Full visual redesign: Libre Franklin + Spectral, an "ink & ledger" navy/blue/gold palette on `app/globals.css`.

*PL-4 / PL-5 Jira tickets may still read "In Progress" though their PRs merged.*

### To do

- **PL-6 (remaining types).** 8 catalog types are still unmodelled (CSA, PSA, DPA, Software License, Partnership, BAA, Pilot). Each is added the same way: a `DOCUMENTS` entry (Key Terms + verbatim clauses + tokens) and a `SUPPORTED` entry in `backend/app/documents.py`. Known cosmetic gap: party-name tokens (`{{provider}}`/`{{partner}}`) repeat many times per clause and show as many bracketed blanks until the chat fills them.
- **Saved-document titles are derived, not editable** (`"<party1> & <party2> — <type>"`); there is no rename. A save re-derives and overwrites the title.

### Backend endpoints (current)

- `GET /health` → `{"status":"ok"}`. CORS origin from `PRELEGAL_CORS_ORIGINS` (default `http://localhost:3000`).
- `POST /auth/signup` (201 / 409), `POST /auth/signin` (200 / 401) — `{email, password}`, min-8 password, email lower-cased, PBKDF2 hashing (`app/security.py`). Both return `{id, email, token}` and create a `sessions` row.
- `GET /auth/me` (200 / 401), `POST /auth/signout` (204) — bearer token in `Authorization`. `current_user` (in `app/auth.py`) is the shared dependency.
- `POST /documents` (201), `GET /documents` (list, most-recently-updated first), `GET /documents/{id}` (200 / 404), `PUT /documents/{id}` (200 / 404, replaces in place + touches `updated_at`), `DELETE /documents/{id}` (204) — all require `current_user`, all scoped to the caller. `payload` is stored as a JSON string, returned parsed. `backend/app/library.py`.
- `POST /ai/chat` — `{messages[], docId, nda, generic}` → `{reply, docId, nda, generic}`, Structured Outputs. `nda` carries the Mutual NDA; `generic` (`{values: {token,value}[], party1, party2}`) carries every other type. An unknown request `docId` falls back to `"mutual-nda"`; an unknown `docId` in the model's reply is coerced back to the request's; the frontend re-checks it with `isDocId`. Used by the drafter.
- `POST /ai/extract` — `{text}` → `ExtractedNda`, one-shot. **Unused by the UI; kept for tests/scripting.**
- All `/ai/*`: `500` without `OPENROUTER_API_KEY`, `502` on upstream failure (errors logged, not returned).
- SQLite via stdlib `sqlite3` (`app/db.py`), `PRELEGAL_DB_PATH` (default `/tmp/prelegal.db`), dropped + recreated on startup — `users`, `sessions`, `documents`.

### Cross-cutting debt (fix under whatever ticket touches it)

- Sessions never expire and are not rate-limited; `/documents` has no pagination. Fine for the disposable V1 DB.
- `backend/uv.lock` is not committed (resolved at image build).
- `NEXT_PUBLIC_API_BASE_URL` is build-time only (default `http://localhost:8000`).
- Chat is non-streaming; the `_CHAT_SYSTEM` prompt in `ai.py` sometimes over-updates `mndaTermMode`/`confTermMode` — tighten it.
- `backend/tests/` needs `uv` or a venv with `fastapi httpx pytest litellm pydantic` (uv is not installed on the dev machine).
