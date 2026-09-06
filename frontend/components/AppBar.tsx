"use client";

import { DOCUMENTS, DOCUMENT_LIST, type DocId } from "@/lib/documents";

export type DraftMode = "ai" | "manual";
export type SaveState = "idle" | "saving" | "saved" | "error";

interface AppBarProps {
  mode: DraftMode;
  onModeChange: (next: DraftMode) => void;
  onDownload: () => void;
  docId?: DocId;
  onDocIdChange?: (next: DocId) => void;
  onSave?: () => void;
  /** Result of the last save attempt — styles the hint line. */
  saveState?: SaveState;
  /** Button text. Defaults to "Save to documents". */
  saveLabel?: string;
  /** Greys the button out (e.g. nothing has changed since the last save). */
  saveDisabled?: boolean;
  /** Short line shown next to Save (e.g. "Saved to your documents"). */
  saveHint?: string;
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

/** The drafting toolbar: document identity on the left, controls on the right. */
export function AppBar({
  mode,
  onModeChange,
  onDownload,
  docId = "mutual-nda",
  onDocIdChange,
  onSave,
  saveState = "idle",
  saveLabel = "Save to documents",
  saveDisabled = false,
  saveHint,
}: AppBarProps) {
  const savingNow = saveState === "saving";
  return (
    <div className="bar">
      <div className="bar-doc">
        <span className="bar-doc-name">{DOCUMENTS[docId].name}</span>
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

        {onSave && (
          <>
            {saveHint && (
              <span className="save-note" data-state={saveState}>
                {saveHint}
              </span>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onSave}
              disabled={savingNow || saveDisabled}
            >
              {savingNow ? "Saving…" : saveLabel}
            </button>
          </>
        )}

        <button type="button" className="btn btn-primary btn-sm" onClick={onDownload}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            width="14"
            height="14"
          >
            <path d="M6 9V2h12v7" />
            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
            <rect x="6" y="14" width="12" height="8" />
          </svg>
          Download PDF
        </button>
      </div>
    </div>
  );
}
