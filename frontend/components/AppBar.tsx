"use client";

import { DOCUMENTS, DOCUMENT_LIST, type DocId } from "@/lib/documents";

export type DraftMode = "ai" | "manual";

interface AppBarProps {
  mode: DraftMode;
  onModeChange: (next: DraftMode) => void;
  onDownload: () => void;
  docId?: DocId;
  onDocIdChange?: (next: DocId) => void;
}

/** Explicit theme override; viewer / OS preference wins until this is clicked. */
function toggleTheme() {
  const root = document.documentElement;
  const current = root.dataset.theme;
  const isDark = current
    ? current === "dark"
    : window.matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = isDark ? "light" : "dark";
}

export function AppBar({
  mode,
  onModeChange,
  onDownload,
  docId = "mutual-nda",
  onDocIdChange,
}: AppBarProps) {
  return (
    <header className="bar">
      <div className="brand">
        <span className="wordmark">
          Pre<b>legal</b>
        </span>
        <span className="doc-chip">{DOCUMENTS[docId].chip}</span>
      </div>

      <div className="bar-actions">
        {mode === "manual" && onDocIdChange && (
          <label className="doc-select">
            <span className="sr-only">Document type</span>
            <select
              value={docId}
              onChange={(e) => onDocIdChange(e.target.value as DocId)}
              aria-label="Document type"
            >
              {DOCUMENT_LIST.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="mode-toggle" role="group" aria-label="Drafting mode">
          <button
            type="button"
            className={`mode-opt${mode === "ai" ? " is-on" : ""}`}
            aria-pressed={mode === "ai"}
            onClick={() => onModeChange("ai")}
          >
            AI
          </button>
          <button
            type="button"
            className={`mode-opt${mode === "manual" ? " is-on" : ""}`}
            aria-pressed={mode === "manual"}
            onClick={() => onModeChange("manual")}
          >
            Manual
          </button>
        </div>
        <button
          type="button"
          className="ghost-btn"
          onClick={toggleTheme}
          aria-label="Switch colour theme"
          title="Switch theme"
        >
          ◐
        </button>
        <button type="button" className="print-btn" onClick={onDownload}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 9V2h12v7" />
            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
            <rect x="6" y="14" width="12" height="8" />
          </svg>
          Download PDF
        </button>
      </div>
    </header>
  );
}
