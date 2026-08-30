import { describe, expect, it } from "vitest";

import {
  type NdaData,
  TOKEN_PROMPT,
  coverPageConfTerm,
  coverPageMndaTerm,
  createEmptyNda,
  formatEffectiveDate,
  formatYears,
  standardTermsValues,
} from "./nda";

describe("createEmptyNda", () => {
  it("returns year-mode defaults and empty strings", () => {
    const nda = createEmptyNda();
    expect(nda).toEqual({
      purpose: "",
      effectiveDate: "",
      mndaTermMode: "years",
      mndaTermYears: 1,
      confTermMode: "years",
      confTermYears: 1,
      governingLaw: "",
      jurisdiction: "",
      party1: { company: "", signatory: "", title: "", noticeAddress: "" },
      party2: { company: "", signatory: "", title: "", noticeAddress: "" },
    });
  });

  it("returns a fresh object each call (no shared party references)", () => {
    const a = createEmptyNda();
    const b = createEmptyNda();
    a.party1.company = "Acme";
    expect(b.party1.company).toBe("");
    expect(a.party1).not.toBe(a.party2);
  });
});

describe("formatYears", () => {
  it("singular vs plural", () => {
    expect(formatYears(1)).toBe("1 year");
    expect(formatYears(2)).toBe("2 years");
    expect(formatYears(10)).toBe("10 years");
  });

  it("guards junk from the number input", () => {
    expect(formatYears(0)).toBe("1 year");
    expect(formatYears(-4)).toBe("1 year");
    expect(formatYears(Number.NaN)).toBe("1 year");
    expect(formatYears(Number.POSITIVE_INFINITY)).toBe("1 year");
  });

  it("floors fractional input", () => {
    expect(formatYears(3.9)).toBe("3 years");
    expect(formatYears(1.2)).toBe("1 year");
  });
});

describe("formatEffectiveDate", () => {
  it("formats a valid ISO date in US long form", () => {
    expect(formatEffectiveDate("2026-09-01")).toBe("September 1, 2026");
    expect(formatEffectiveDate("2026-12-31")).toBe("December 31, 2026");
  });

  it("returns '' for empty or malformed input", () => {
    expect(formatEffectiveDate("")).toBe("");
    expect(formatEffectiveDate("2026-09")).toBe("");
    expect(formatEffectiveDate("not-a-date")).toBe("");
    expect(formatEffectiveDate("2026/09/01")).toBe("");
  });

  it("rejects out-of-range parts instead of rolling them over", () => {
    expect(formatEffectiveDate("2026-13-01")).toBe("");
    expect(formatEffectiveDate("2026-02-30")).toBe("");
    expect(formatEffectiveDate("2026-00-10")).toBe("");
  });
});

const base = createEmptyNda();

describe("coverPageMndaTerm", () => {
  it("year mode", () => {
    expect(coverPageMndaTerm({ ...base, mndaTermMode: "years", mndaTermYears: 1 })).toBe(
      "Expires 1 year from the Effective Date.",
    );
    expect(coverPageMndaTerm({ ...base, mndaTermMode: "years", mndaTermYears: 5 })).toBe(
      "Expires 5 years from the Effective Date.",
    );
  });

  it("open mode ignores the year value", () => {
    expect(
      coverPageMndaTerm({ ...base, mndaTermMode: "open", mndaTermYears: 9 }),
    ).toBe("Continues until terminated in accordance with the terms of the MNDA.");
  });
});

describe("coverPageConfTerm", () => {
  it("year mode mentions trade secrets", () => {
    const text = coverPageConfTerm({
      ...base,
      confTermMode: "years",
      confTermYears: 2,
    });
    expect(text).toMatch(/^2 years from the Effective Date/);
    expect(text).toMatch(/trade secret under applicable laws\.$/);
  });

  it("perpetuity mode", () => {
    expect(
      coverPageConfTerm({ ...base, confTermMode: "perpetuity" }),
    ).toBe("In perpetuity.");
  });
});

describe("standardTermsValues", () => {
  it("trims free-text fields and formats the date", () => {
    const values = standardTermsValues({
      ...base,
      purpose: "  evaluating a deal  ",
      governingLaw: " Delaware ",
      jurisdiction: "  New Castle County, Delaware ",
      effectiveDate: "2026-09-01",
    });
    expect(values.purpose).toBe("evaluating a deal");
    expect(values.law).toBe("Delaware");
    expect(values.juris).toBe("New Castle County, Delaware");
    expect(values.effective).toBe("September 1, 2026");
  });

  it("leaves free-text tokens empty when unset", () => {
    const values = standardTermsValues(base);
    expect(values.purpose).toBe("");
    expect(values.law).toBe("");
    expect(values.juris).toBe("");
    expect(values.effective).toBe("");
  });

  it("always produces prose for mndaTerm / confTerm (never empty)", () => {
    const yearMode = standardTermsValues(base);
    expect(yearMode.mndaTerm).toBe("1 year from the Effective Date");
    expect(yearMode.confTerm).toMatch(/^1 year from the Effective Date, but/);

    const openMode = standardTermsValues({
      ...base,
      mndaTermMode: "open",
      confTermMode: "perpetuity",
    });
    expect(openMode.mndaTerm).toBe(
      "MNDA Term (which continues until either party terminates this MNDA)",
    );
    expect(openMode.confTerm).toBe(
      "Term of Confidentiality, which continues in perpetuity",
    );
  });

  it("returns exactly the six known tokens", () => {
    expect(Object.keys(standardTermsValues(base)).sort()).toEqual(
      ["confTerm", "effective", "juris", "law", "mndaTerm", "purpose"].sort(),
    );
  });
});

describe("TOKEN_PROMPT", () => {
  it("has a non-empty prompt for every token key", () => {
    const keys: (keyof NdaData | string)[] = Object.keys(TOKEN_PROMPT);
    expect(keys.sort()).toEqual(
      ["confTerm", "effective", "juris", "law", "mndaTerm", "purpose"].sort(),
    );
    for (const value of Object.values(TOKEN_PROMPT)) {
      expect(value.trim().length).toBeGreaterThan(0);
    }
  });
});
