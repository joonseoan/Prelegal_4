"use client";

import { useEffect, useRef, useState } from "react";

interface SaveNameDialogProps {
  /** Pre-filled name (the derived title). */
  defaultName: string;
  onConfirm: (name: string) => void;
  onCancel: () => void;
}

/** Asks for a name the first time a draft is saved. */
export function SaveNameDialog({
  defaultName,
  onConfirm,
  onCancel,
}: SaveNameDialogProps) {
  const [name, setName] = useState(defaultName);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const trimmed = name.trim();

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <form
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-name-title"
        onSubmit={(e) => {
          e.preventDefault();
          if (trimmed) onConfirm(trimmed);
        }}
      >
        <h2 id="save-name-title" className="modal-title">
          Name this document
        </h2>
        <p className="modal-note">
          It shows up under this name in My documents. You can&rsquo;t rename it
          later.
        </p>
        <input
          ref={inputRef}
          type="text"
          aria-label="Document name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-quiet btn-sm"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={!trimmed}
          >
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
