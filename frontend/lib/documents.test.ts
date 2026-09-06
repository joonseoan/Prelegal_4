import { describe, expect, it } from "vitest";

import {
  DOCUMENTS,
  DOCUMENT_LIST,
  DOC_IDS,
  emptyGenericDoc,
  isDocId,
  promptsFor,
} from "./documents";

const MODELLED = DOCUMENT_LIST.filter((d) => d.id !== "mutual-nda");

describe("document registry", () => {
  it("exposes one entry per id, in order", () => {
    expect(DOCUMENT_LIST.map((d) => d.id)).toEqual([...DOC_IDS]);
    for (const id of DOC_IDS) expect(DOCUMENTS[id].id).toBe(id);
  });

  it("recognises its own ids and rejects others", () => {
    expect(isDocId("sla")).toBe(true);
    expect(isDocId("employment-agreement")).toBe(false);
  });

  it("keeps the Mutual NDA as metadata only (it has its own renderer)", () => {
    expect(DOCUMENTS["mutual-nda"].clauses).toHaveLength(0);
    expect(DOCUMENTS["mutual-nda"].keyTerms).toHaveLength(0);
  });

  it.each(MODELLED)("$name has clauses and Key Terms", (doc) => {
    expect(doc.clauses.length).toBeGreaterThan(0);
    expect(doc.keyTerms.length).toBeGreaterThan(0);
    expect(doc.attribution.toLowerCase()).toContain("cc by 4.0");
  });

  it.each(MODELLED)(
    "$name: every {{token}} in the clauses has a Key Term",
    (doc) => {
      const known = new Set(doc.keyTerms.map((f) => f.token));
      for (const clause of doc.clauses) {
        const tokens = clause.body.match(/\{\{([a-zA-Z]+)\}\}/g) ?? [];
        for (const raw of tokens) {
          const token = raw.slice(2, -2);
          expect(known, `${doc.id}: unknown token ${raw}`).toContain(token);
        }
        // no half-open braces slipped through transcription
        expect(clause.body.replace(/\{\{[a-zA-Z]+\}\}/g, "")).not.toMatch(
          /[{}]/,
        );
      }
    },
  );

  it.each(MODELLED)("$name: clause numbers are unique", (doc) => {
    // ClauseList keys on `number`; a duplicate would silently drop a clause.
    const numbers = doc.clauses.map((c) => c.number).filter(Boolean);
    expect(new Set(numbers).size).toBe(numbers.length);
  });

  it.each(MODELLED)("$name: keyTerm tokens are unique camelCase", (doc) => {
    const seen = new Set<string>();
    for (const f of doc.keyTerms) {
      expect(f.token).toMatch(/^[a-z][a-zA-Z]*$/);
      expect(seen.has(f.token)).toBe(false);
      seen.add(f.token);
    }
  });

  it("promptsFor maps every token to its prompt", () => {
    const prompts = promptsFor(DOCUMENTS["sla"]);
    expect(prompts.provider).toBe("the Provider");
  });

  it("emptyGenericDoc starts blank", () => {
    const g = emptyGenericDoc();
    expect(g.values).toEqual({});
    expect(g.party1.company).toBe("");
  });
});
