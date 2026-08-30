# Prelegal — Mutual NDA Drafter (frontend)

Prototype for **[PL-3](https://joonseoan180.atlassian.net/browse/PL-3)**: a web app
that turns the Common Paper **Mutual NDA** template into a finished document.

The user fills six Cover Page terms in a form; the full agreement (filled Cover
Page + verbatim Standard Terms) renders live beside it; **Download PDF** prints
the document through the browser's print dialog ("Save as PDF").

## Run

```bash
npm install
npm run dev      # http://localhost:3000
```

```bash
npm run build && npm run start   # production build
npm run lint
```

## Layout

| Path | Purpose |
| --- | --- |
| `app/page.tsx` | Client page; owns the `NdaData` state, composes the app bar, form, and document. |
| `app/layout.tsx` | Loads the three typefaces (Newsreader / IBM Plex Sans / IBM Plex Mono) and sets metadata. |
| `app/globals.css` | Design tokens (light + dark), component styles, and the print stylesheet. |
| `components/DraftingForm.tsx` | Controlled form for the six Cover Page terms and both parties. |
| `components/Instrument.tsx` | The rendered agreement — this is what prints. |
| `components/Blank.tsx` | A single fill-in-the-blank value: `[prompt]` while empty, plain ink once filled. |
| `components/RichText.tsx` | Renders clause text with `{{token}}` variables and `**bold**` defined terms. |
| `lib/nda.ts` | `NdaData` model, defaults, and date / term text helpers. |
| `lib/standardTerms.ts` | The 11 Standard Terms clauses, verbatim from `../templates/mutual-nda.md`. |

## Notes

- Entirely client-side — no API, no backend, no persistence.
- Standard Terms text is © Common Paper, used under CC BY 4.0; the attribution
  line stays on every generated document.
- Only the MNDA is wired up (per PL-3). The clause data and rich-text renderer
  are structured so other Common Paper templates can be added the same way.
