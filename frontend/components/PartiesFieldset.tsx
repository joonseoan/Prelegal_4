"use client";

import type { PartyData } from "@/lib/nda";

interface PartiesFieldsetProps {
  party1: PartyData;
  party2: PartyData;
  onChange: (which: "party1" | "party2", patch: Partial<PartyData>) => void;
}

const PARTY_FIELDS: { key: keyof PartyData; label: string; placeholder: string }[] =
  [
    { key: "company", label: "Company", placeholder: "Acme, Inc." },
    { key: "signatory", label: "Signatory", placeholder: "Dana Reyes" },
    { key: "title", label: "Title", placeholder: "CEO" },
    {
      key: "noticeAddress",
      label: "Notice address",
      placeholder: "legal@acme.com",
    },
  ];

/** The two-party name / signatory / title / notice-address grid. */
export function PartiesFieldset({
  party1,
  party2,
  onChange,
}: PartiesFieldsetProps) {
  const parties = { party1, party2 } as const;
  return (
    <div className="party-grid">
      {(["party1", "party2"] as const).map((which, i) => (
        <div className="party-col" key={which}>
          <h4>{i === 0 ? "Party 1" : "Party 2"}</h4>
          {PARTY_FIELDS.map((field) => {
            const id = `f-${which}-${field.key}`;
            return (
              <div key={field.key}>
                <label className="sub" htmlFor={id}>
                  {field.label}
                </label>
                <input
                  id={id}
                  type="text"
                  value={parties[which][field.key]}
                  onChange={(e) => onChange(which, { [field.key]: e.target.value })}
                  placeholder={field.placeholder}
                />
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
