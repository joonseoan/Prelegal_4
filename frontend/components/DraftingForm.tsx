"use client";

import { useEffect, useRef } from "react";

import type { NdaData, PartyData } from "@/lib/nda";
import { PartiesFieldset } from "./PartiesFieldset";

interface DraftingFormProps {
  data: NdaData;
  onChange: (next: NdaData) => void;
  /** Focus the first field on mount (used when the document type changes). */
  autoFocus?: boolean;
}

export function DraftingForm({ data, onChange, autoFocus }: DraftingFormProps) {
  const purposeRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (autoFocus) purposeRef.current?.focus();
  }, [autoFocus]);

  const set = (patch: Partial<NdaData>) => onChange({ ...data, ...patch });
  const setParty = (
    which: "party1" | "party2",
    patch: Partial<PartyData>,
  ) => set({ [which]: { ...data[which], ...patch } });

  return (
    <form className="console" autoComplete="off" onSubmit={(e) => e.preventDefault()}>
      <div className="console-head">
        <p className="console-eyebrow">Drafting — Cover Page</p>
        <p className="console-note">
          Fill in the six terms. The agreement beside this updates as you type;
          bracketed blanks close as each field is completed.
        </p>
      </div>

      <div className="field-list">
        {/* 01 — Purpose */}
        <div className="field">
          <div className="field-idx">01</div>
          <div className="field-body">
            <span className="field-label" id="lbl-purpose">
              Purpose
            </span>
            <span className="field-hint">
              How the disclosed Confidential Information may be used.
            </span>
            <textarea
              ref={purposeRef}
              aria-labelledby="lbl-purpose"
              value={data.purpose}
              onChange={(e) => set({ purpose: e.target.value })}
              placeholder="evaluating whether to enter into a business relationship with the other party"
            />
          </div>
        </div>

        {/* 02 — Effective date */}
        <div className="field">
          <div className="field-idx">02</div>
          <div className="field-body">
            <label className="field-label" htmlFor="f-effective">
              Effective date
            </label>
            <input
              id="f-effective"
              type="date"
              value={data.effectiveDate}
              onChange={(e) => set({ effectiveDate: e.target.value })}
            />
          </div>
        </div>

        {/* 03 — MNDA term */}
        <div className="field">
          <div className="field-idx">03</div>
          <div className="field-body">
            <span className="field-label">Term of this NDA</span>
            <span className="field-hint">
              How long the NDA itself stays in force.
            </span>
            <div
              className={`radio-row${
                data.mndaTermMode === "years" ? "" : " is-muted"
              }`}
            >
              <input
                type="radio"
                id="mnda-years"
                name="mndaTerm"
                checked={data.mndaTermMode === "years"}
                onChange={() => set({ mndaTermMode: "years" })}
              />
              <label htmlFor="mnda-years">Expires</label>
              <input
                className="inline-num"
                type="number"
                min={1}
                max={99}
                aria-label="Number of years the NDA stays in force"
                value={data.mndaTermYears}
                onChange={(e) =>
                  set({ mndaTermYears: Number(e.target.value) })
                }
              />
              <span>year(s) from the effective date</span>
            </div>
            <div
              className={`radio-row${
                data.mndaTermMode === "open" ? "" : " is-muted"
              }`}
            >
              <input
                type="radio"
                id="mnda-open"
                name="mndaTerm"
                checked={data.mndaTermMode === "open"}
                onChange={() => set({ mndaTermMode: "open" })}
              />
              <label htmlFor="mnda-open">
                Continues until terminated in accordance with the MNDA
              </label>
            </div>
          </div>
        </div>

        {/* 04 — Confidentiality period */}
        <div className="field">
          <div className="field-idx">04</div>
          <div className="field-body">
            <span className="field-label">Confidentiality period</span>
            <span className="field-hint">
              How long confidentiality obligations survive.
            </span>
            <div
              className={`radio-row${
                data.confTermMode === "years" ? "" : " is-muted"
              }`}
            >
              <input
                type="radio"
                id="conf-years"
                name="confTerm"
                checked={data.confTermMode === "years"}
                onChange={() => set({ confTermMode: "years" })}
              />
              <label htmlFor="conf-years">Protected for</label>
              <input
                className="inline-num"
                type="number"
                min={1}
                max={99}
                aria-label="Number of years confidentiality obligations survive"
                value={data.confTermYears}
                onChange={(e) =>
                  set({ confTermYears: Number(e.target.value) })
                }
              />
              <span>year(s) from the effective date</span>
            </div>
            <div
              className={`radio-row${
                data.confTermMode === "perpetuity" ? "" : " is-muted"
              }`}
            >
              <input
                type="radio"
                id="conf-perp"
                name="confTerm"
                checked={data.confTermMode === "perpetuity"}
                onChange={() => set({ confTermMode: "perpetuity" })}
              />
              <label htmlFor="conf-perp">In perpetuity</label>
            </div>
          </div>
        </div>

        {/* 05 — Governing law & jurisdiction */}
        <div className="field">
          <div className="field-idx">05</div>
          <div className="field-body">
            <span className="field-label">Governing law &amp; jurisdiction</span>
            <div>
              <label className="sub" htmlFor="f-law">
                Governing law (state)
              </label>
              <input
                id="f-law"
                type="text"
                value={data.governingLaw}
                onChange={(e) => set({ governingLaw: e.target.value })}
                placeholder="Delaware"
              />
            </div>
            <div>
              <label className="sub" htmlFor="f-juris">
                Jurisdiction (courts located in…)
              </label>
              <input
                id="f-juris"
                type="text"
                value={data.jurisdiction}
                onChange={(e) => set({ jurisdiction: e.target.value })}
                placeholder="New Castle County, Delaware"
              />
            </div>
          </div>
        </div>

        {/* 06 — The parties */}
        <div className="field">
          <div className="field-idx">06</div>
          <div className="field-body">
            <span className="field-label">The parties</span>
            <PartiesFieldset
              party1={data.party1}
              party2={data.party2}
              onChange={setParty}
            />
          </div>
        </div>
      </div>
    </form>
  );
}
