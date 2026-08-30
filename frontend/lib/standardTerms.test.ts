import { describe, expect, it } from "vitest";

import { STANDARD_TERMS, STANDARD_TERMS_ATTRIBUTION } from "./standardTerms";

const KNOWN_TOKENS = [
  "purpose",
  "effective",
  "mndaTerm",
  "confTerm",
  "law",
  "juris",
];

describe("STANDARD_TERMS", () => {
  it("has the 11 Common Paper clauses", () => {
    expect(STANDARD_TERMS).toHaveLength(11);
  });

  it("every clause has a non-empty heading and body", () => {
    for (const clause of STANDARD_TERMS) {
      expect(clause.heading.trim().length).toBeGreaterThan(0);
      expect(clause.body.trim().length).toBeGreaterThan(0);
    }
  });

  it("only ever references known {{tokens}}", () => {
    const used = new Set<string>();
    for (const clause of STANDARD_TERMS) {
      for (const match of clause.body.matchAll(/\{\{(\w+)\}\}/g)) {
        used.add(match[1]);
      }
    }
    for (const token of used) {
      expect(KNOWN_TOKENS).toContain(token);
    }
  });

  it("exercises every known token at least once across the clauses", () => {
    const allBodies = STANDARD_TERMS.map((c) => c.body).join(" ");
    for (const token of KNOWN_TOKENS) {
      expect(allBodies).toContain(`{{${token}}}`);
    }
  });

  it("has balanced ** bold markers in every clause", () => {
    for (const clause of STANDARD_TERMS) {
      const stars = (clause.body.match(/\*\*/g) ?? []).length;
      expect(stars % 2).toBe(0);
    }
  });

  it("clause 5 carries the term tokens (regression: camelCase tokens)", () => {
    const termClause = STANDARD_TERMS[4];
    expect(termClause.heading).toBe("Term and Termination");
    expect(termClause.body).toContain("{{mndaTerm}}");
    expect(termClause.body).toContain("{{confTerm}}");
  });
});

describe("STANDARD_TERMS_ATTRIBUTION", () => {
  it("keeps the CC BY 4.0 credit", () => {
    expect(STANDARD_TERMS_ATTRIBUTION).toContain("CC BY 4.0");
    expect(STANDARD_TERMS_ATTRIBUTION).toContain("Common Paper");
  });
});
