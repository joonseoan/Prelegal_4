# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Prelegal is a platform for creating and modifying common legal agreements. **Work in progress** (see `README.md`). It has two parts:

- **`templates/` + `catalog.json`** — a curated dataset of Common Paper legal-agreement templates in Markdown, copied **verbatim**. Everything in `templates/` is CC BY 4.0 (`templates/LICENSE.txt`). `catalog.json` is the machine-readable index: `name`, `description`, `filename`, and source repo/URL per entry. The app's document content is derived from these files, not re-authored.
- **`frontend/`** — a Next.js 16 (App Router, TypeScript) app. Currently a single feature: the **Mutual NDA drafter**. Entirely client-side — no backend, no API routes, no persistence.

Work tracks in Jira project **PL** (`https://joonseoan180.atlassian.net`). Branch from `main`, open a PR, and put the ticket id (e.g. `PL-3`) in the branch name and PR body.

## Commands

All commands run from `frontend/`.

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

## Frontend architecture

The whole app is one client route. Understanding it means reading `app/page.tsx`, `lib/nda.ts`, `lib/standardTerms.ts`, `components/RichText.tsx`, and `app/globals.css` together.

**State & data flow.** `app/page.tsx` (`"use client"`) holds the entire form state in one `NdaData` object via `useState`. `DraftingForm` renders fully controlled inputs and reports every change as `onChange(next: NdaData)`; `page.tsx` swaps the object and passes it to `Instrument`, which renders the live document. There is no router beyond `/` and nothing is persisted or fetched.

**The document = Cover Page + Standard Terms.**
- The **Cover Page** is the fill-in-the-blank part, modeled by `NdaData` in `lib/nda.ts` (`createEmptyNda()` for defaults; helpers `formatEffectiveDate`, `formatYears`, `coverPageMndaTerm`, `coverPageConfTerm`, `standardTermsValues`).
- The **Standard Terms** are 11 fixed clauses in `lib/standardTerms.ts`, text **verbatim** from `templates/mutual-nda.md`. `STANDARD_TERMS_ATTRIBUTION` (the Common Paper CC BY 4.0 credit) is rendered on every document and must stay.
- Six variables — `purpose`, `effective`, `mndaTerm`, `confTerm`, `law`, `juris` — flow from the form into both the Cover Page and the clauses via `standardTermsValues(data)`.

**Clause markup (render-only), parsed by `components/RichText.tsx`.** Clause bodies carry `{{token}}` for the six variables (camelCase names like `{{mndaTerm}}`) and `**bold**` for defined terms. `renderRichText(text, values)` splits on a single regex and maps segments to `<Blank>` / `<strong>` / text. If you add a token, update the `SEGMENT` regex, `StandardTermsToken`, `standardTermsValues`, and `TOKEN_PROMPT`.

**`components/Blank.tsx`** renders one Cover Page value. Empty or whitespace → the `[prompt]` on a tinted highlight (`.ph.is-empty`; the brackets come from CSS `::before/::after`); filled → plain ink with a brief `.flash` transition.

**Download = print.** "Download PDF" calls `window.print()`. `app/globals.css` `@media print` hides the app chrome (`.bar`, `.console`) and lays out only `.sheet` with page margins.

**Styling** is hand-written CSS in `app/globals.css`, not Tailwind (the Tailwind deps are installed but the app uses semantic class names). Design tokens (`--paper`, `--ink`, `--seal`, `--font-*`, …) are defined three times — bare `:root` (light), `@media (prefers-color-scheme: dark)` guarded with `:root:not([data-theme="light"])`, and `:root[data-theme="dark"]` — so style components through the tokens, never inside a media/`[data-theme]` block. `color-scheme` and `scrollbar-width`/`scrollbar-color` are set so native scrollbars and controls match the theme in every browser.

**Layout.** Desktop is a fixed-height flex shell: `.workspace` is a grid whose two columns (`.console` form, `.sheet-frame` document) scroll **independently**. At `≤900px` and under `@media print` this reverts to a single normal page scroll. Fonts load via `next/font` in `app/layout.tsx` and are exposed as the `--font-newsreader` / `--font-plex-sans` / `--font-plex-mono` CSS variables.

## Conventions & gotchas

- **Verbatim templates.** Do not paraphrase Standard Terms text or drop the CC BY 4.0 attribution. New Common Paper templates are added the same structured way (clause array + `RichText` tokens).
- **`.gitignore` hides `frontend/lib/`.** The root `.gitignore` Python packaging block (`lib/`, `lib64/`, `build/`, `dist/`) matches by basename at any depth. `frontend/lib/` is re-included with `!frontend/lib/` right after the Node section — keep that negation, and confirm `git status` shows new `frontend/lib/*` files before committing.
- **Node 20 pins.** Tests use `jsdom@^26` and `@testing-library/jest-dom@^6`; newer majors require Node 22. `vitest.config.mts` maps `@/*` to the `frontend/` root and runs in jsdom.
- **`next.config.ts`** pins `turbopack.root` to `frontend/` so lockfiles in parent directories are ignored.
- Tests live next to the file under test as `*.test.ts` / `*.test.tsx`.
