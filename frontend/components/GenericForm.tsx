"use client";

import { useEffect, useRef } from "react";

import type { DocumentType, GenericDoc } from "@/lib/documents";
import type { PartyData } from "@/lib/nda";
import { PartiesFieldset } from "./PartiesFieldset";

interface GenericFormProps {
  doc: DocumentType;
  value: GenericDoc;
  onChange: (next: GenericDoc) => void;
  /** Focus the first field on mount (used when the document type changes). */
  autoFocus?: boolean;
}

/** Auto-generated Cover Page form: one input per Key Term, plus the parties. */
export function GenericForm({ doc, value, onChange, autoFocus }: GenericFormProps) {
  const firstFieldRef = useRef<HTMLTextAreaElement | HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) firstFieldRef.current?.focus();
  }, [autoFocus]);

  const setValue = (token: string, next: string) =>
    onChange({ ...value, values: { ...value.values, [token]: next } });
  const setParty = (which: "party1" | "party2", patch: Partial<PartyData>) =>
    onChange({ ...value, [which]: { ...value[which], ...patch } });

  return (
    <form
      className="console"
      autoComplete="off"
      onSubmit={(e) => e.preventDefault()}
    >
      <div className="console-head">
        <p className="console-eyebrow">Drafting — {doc.name}</p>
        <p className="console-note">
          Fill in the Key Terms. The agreement beside this updates as you type;
          bracketed blanks close as each field is completed.
        </p>
      </div>

      <div className="field-list">
        {doc.keyTerms.map((field, i) => {
          const id = `f-kt-${field.token}`;
          const common = {
            id,
            value: value.values[field.token] ?? "",
            placeholder: field.prompt,
            onChange: (
              e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
            ) => setValue(field.token, e.target.value),
          };
          return (
            <div className="field" key={field.token}>
              <div className="field-idx">{String(i + 1).padStart(2, "0")}</div>
              <div className="field-body">
                <label className="field-label" htmlFor={id}>
                  {field.label}
                </label>
                {field.hint && <span className="field-hint">{field.hint}</span>}
                {field.type === "textarea" ? (
                  <textarea
                    {...common}
                    ref={
                      i === 0
                        ? (firstFieldRef as React.RefObject<HTMLTextAreaElement>)
                        : undefined
                    }
                  />
                ) : (
                  <input
                    type="text"
                    {...common}
                    ref={
                      i === 0
                        ? (firstFieldRef as React.RefObject<HTMLInputElement>)
                        : undefined
                    }
                  />
                )}
              </div>
            </div>
          );
        })}

        <div className="field">
          <div className="field-idx">
            {String(doc.keyTerms.length + 1).padStart(2, "0")}
          </div>
          <div className="field-body">
            <span className="field-label">The parties</span>
            <PartiesFieldset
              party1={value.party1}
              party2={value.party2}
              onChange={setParty}
            />
          </div>
        </div>
      </div>
    </form>
  );
}
