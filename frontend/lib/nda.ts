/**
 * Data model and text helpers for the Mutual NDA drafter.
 *
 * The document that gets rendered is the Common Paper Mutual NDA: a Cover Page
 * (the fill-in-the-blank part, modelled here) followed by the fixed Standard
 * Terms (see `standardTerms.ts`). Six Cover Page variables flow into both.
 */

export type MndaTermMode = "years" | "open";
export type ConfTermMode = "years" | "perpetuity";

export interface PartyData {
  company: string;
  signatory: string;
  title: string;
  noticeAddress: string;
}

export interface NdaData {
  purpose: string;
  /** ISO `yyyy-mm-dd` as produced by `<input type="date">`; "" when unset. */
  effectiveDate: string;
  mndaTermMode: MndaTermMode;
  mndaTermYears: number;
  confTermMode: ConfTermMode;
  confTermYears: number;
  governingLaw: string;
  jurisdiction: string;
  party1: PartyData;
  party2: PartyData;
}

export const emptyParty = (): PartyData => ({
  company: "",
  signatory: "",
  title: "",
  noticeAddress: "",
});

export const createEmptyNda = (): NdaData => ({
  purpose: "",
  effectiveDate: "",
  mndaTermMode: "years",
  mndaTermYears: 1,
  confTermMode: "years",
  confTermYears: 1,
  governingLaw: "",
  jurisdiction: "",
  party1: emptyParty(),
  party2: emptyParty(),
});

/** `1` → "1 year", `3` → "3 years". Guards against junk from the number input. */
export function formatYears(value: number): string {
  const n = Number.isFinite(value) && value >= 1 ? Math.floor(value) : 1;
  return `${n} ${n === 1 ? "year" : "years"}`;
}

/** ISO date → "August 30, 2026". Returns "" for empty or invalid input. */
export function formatEffectiveDate(iso: string): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return "";
  const [y, m, d] = parts.map(Number);
  const date = new Date(y, m - 1, d);
  // Reject anything that didn't round-trip (NaN parts, or out-of-range values
  // that Date silently rolls over, e.g. month 13 or day 40).
  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  ) {
    return "";
  }
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/** Sentence shown under "MNDA Term" on the Cover Page. */
export function coverPageMndaTerm(data: NdaData): string {
  return data.mndaTermMode === "years"
    ? `Expires ${formatYears(data.mndaTermYears)} from the Effective Date.`
    : "Continues until terminated in accordance with the terms of the MNDA.";
}

/** Sentence shown under "Term of Confidentiality" on the Cover Page. */
export function coverPageConfTerm(data: NdaData): string {
  return data.confTermMode === "years"
    ? `${formatYears(data.confTermYears)} from the Effective Date, but in the case of trade secrets until the Confidential Information is no longer considered a trade secret under applicable laws.`
    : "In perpetuity.";
}

/** Keys interpolated into the Standard Terms clauses. */
export type StandardTermsToken =
  | "purpose"
  | "effective"
  | "mndaTerm"
  | "confTerm"
  | "law"
  | "juris";

/**
 * Values substituted into the Standard Terms. `mndaTerm` / `confTerm` always
 * resolve to real prose (a mode is always selected); the other four are user
 * text and render as an open blank while empty.
 */
export function standardTermsValues(
  data: NdaData,
): Record<StandardTermsToken, string> {
  return {
    purpose: data.purpose.trim(),
    effective: formatEffectiveDate(data.effectiveDate),
    law: data.governingLaw.trim(),
    juris: data.jurisdiction.trim(),
    mndaTerm:
      data.mndaTermMode === "years"
        ? `${formatYears(data.mndaTermYears)} from the Effective Date`
        : "MNDA Term (which continues until either party terminates this MNDA)",
    confTerm:
      data.confTermMode === "years"
        ? `${formatYears(data.confTermYears)} from the Effective Date, but in the case of trade secrets until the Confidential Information is no longer a trade secret under applicable law`
        : "Term of Confidentiality, which continues in perpetuity",
  };
}

/** Prompt text shown inside an unfilled blank, per token. */
export const TOKEN_PROMPT: Record<StandardTermsToken, string> = {
  purpose: "the purpose",
  effective: "today’s date",
  mndaTerm: "the MNDA term",
  confTerm: "the term of confidentiality",
  law: "fill in state",
  juris: "city or county and state",
};
