# Prelegal

A platform for creating and modifying common legal agreements. **Work in progress.**

Jira project: **PL** (`https://joonseoan180.atlassian.net`). Branch from `main`, open a PR, reference the ticket (e.g. `PL-3`) in the branch name and PR body.

## Layout

| Path | What |
| --- | --- |
| `templates/` | Common Paper legal-agreement templates in Markdown, copied verbatim. Every file here is CC BY 4.0 (see `templates/LICENSE.txt`). |
| `catalog.json` | Index of the templates: `name`, `description`, `filename`, plus source repo/URL per entry. |
| `frontend/` | Next.js 16 (App Router, TypeScript) app. Currently the Mutual NDA drafter (PL-3). Entirely client-side, no backend. |

## Working in `frontend/`

```bash
cd frontend
npm install
npm run dev        # http://localhost:3000
npm run verify     # lint + typecheck + test + build — run before pushing
```

- Tests: Vitest + Testing Library + jsdom. Put `*.test.ts(x)` next to the file under test.
- Styling lives in `app/globals.css` as plain CSS with design tokens (light + dark). Tailwind is installed but unused.
- `lib/standardTerms.ts` holds the 11 Standard Terms clauses **verbatim** from `templates/mutual-nda.md`. Do not paraphrase; the Common Paper CC BY 4.0 attribution line stays on every generated document.
- Clause text uses two render-only conventions: `{{token}}` for Cover Page variables (camelCase — `mndaTerm`, `confTerm`) and `**bold**` for defined terms.

## Gotcha: `.gitignore` and `frontend/lib/`

The root `.gitignore` has a Python packaging block (`lib/`, `lib64/`, `build/`, `dist/`) that matches by basename at any depth. `frontend/lib/` is explicitly re-included right after the Node section — keep that negation, and check `git status` shows new `frontend/lib/*` files before committing.
