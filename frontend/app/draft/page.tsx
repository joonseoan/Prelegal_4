"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

import { AppBar, type DraftMode, type SaveState } from "@/components/AppBar";
import { ChatConsole } from "@/components/ChatConsole";
import { DocumentSheet } from "@/components/DocumentSheet";
import { DraftingForm } from "@/components/DraftingForm";
import { GenericForm } from "@/components/GenericForm";
import { SaveNameDialog } from "@/components/SaveNameDialog";
import { SiteHeader } from "@/components/SiteHeader";
import {
  ApiError,
  type ChatMessage,
  type DraftState,
  getDocument,
  saveDocument,
  updateDocument,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { DOCUMENTS, type DocId, emptyGenericDoc } from "@/lib/documents";
import { createEmptyNda } from "@/lib/nda";

/** The name suggested in the "Name this document" dialog. */
function suggestedTitle(state: DraftState): string {
  const name = DOCUMENTS[state.docId].name;
  const a =
    state.docId === "mutual-nda"
      ? state.nda.party1.company
      : state.generic.party1.company;
  const b =
    state.docId === "mutual-nda"
      ? state.nda.party2.company
      : state.generic.party2.company;
  const parties = [a, b].map((s) => s.trim()).filter(Boolean);
  return parties.length ? `${parties.join(" & ")} — ${name}` : `${name} draft`;
}

/** A stable signature of the draft, used to tell "changed since last save". */
function snapshotOf(state: DraftState): string {
  return JSON.stringify({
    docId: state.docId,
    nda: state.nda,
    generic: state.generic,
  });
}

function DraftWorkspace() {
  const { token } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const loadId = params.get("doc");

  const [docId, setDocId] = useState<DocId>("mutual-nda");
  const [nda, setNda] = useState(createEmptyNda);
  const [generic, setGeneric] = useState(emptyGenericDoc);
  const [mode, setMode] = useState<DraftMode>("ai");
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  // Saved-document tracking. `savedId` is the row this draft maps to (null until
  // the first save); `savedTitle` is the name the user gave it; `savedSnapshot`
  // is what the draft looked like at that save.
  const [savedId, setSavedId] = useState<number | null>(null);
  const [savedTitle, setSavedTitle] = useState<string | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [naming, setNaming] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const draft: DraftState = { docId, nda, generic };
  const currentSnapshot = snapshotOf(draft);
  const isDirty = savedSnapshot === null || savedSnapshot !== currentSnapshot;

  const applyDraft = (next: DraftState) => {
    setDocId(next.docId);
    setNda(next.nda);
    setGeneric(next.generic);
  };

  /** Switching type by hand starts that document from scratch — a new save. */
  const pickDocId = (next: DocId) => {
    setDocId(next);
    setGeneric(emptyGenericDoc());
    if (next === "mutual-nda") setNda(createEmptyNda());
    setSavedId(null);
    setSavedTitle(null);
    setSavedSnapshot(null);
    setSaveState("idle");
    if (loadId) router.replace("/draft");
  };

  // Guards against a second Save firing before the first has re-rendered.
  const savingRef = useRef(false);

  // Load a saved document when arriving from the history view (?doc=<id>).
  const loadedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!loadId || !token || loadedRef.current === loadId) return;
    loadedRef.current = loadId;
    let cancelled = false;
    getDocument(token, Number(loadId))
      .then((doc) => {
        if (cancelled) return;
        const loaded: DraftState = {
          docId: doc.docId,
          nda: doc.payload.nda ?? createEmptyNda(),
          generic: doc.payload.generic ?? emptyGenericDoc(),
        };
        applyDraft(loaded);
        setMode("manual");
        setSavedId(doc.id);
        setSavedTitle(doc.title);
        setSavedSnapshot(snapshotOf(loaded));
        setSaveState("idle");
        setLoadError(null);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError("Couldn't open that document — it may have been deleted.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [loadId, token]);

  /** POST (first save) or PUT (re-save) with the given title. */
  async function persist(title: string) {
    if (savingRef.current || !token) return;
    const input = { docId, title, payload: { nda, generic } };
    const snap = currentSnapshot;
    const firstSave = savedId === null;
    savingRef.current = true;
    setSaveState("saving");
    try {
      let saved;
      if (savedId === null) {
        saved = await saveDocument(token, input);
      } else {
        try {
          saved = await updateDocument(token, savedId, input);
        } catch (err) {
          if (err instanceof ApiError && err.status === 404) {
            // The row was deleted elsewhere — recreate it rather than dead-end.
            saved = await saveDocument(token, input);
          } else {
            throw err;
          }
        }
      }
      setSavedId(saved.id);
      setSavedTitle(saved.title);
      setSavedSnapshot(snap);
      setSaveState("saved");
      if (firstSave) {
        // Pin the URL to the new row so a reload re-loads it instead of
        // creating a duplicate.
        loadedRef.current = String(saved.id);
        router.replace(`/draft?doc=${saved.id}`);
      }
    } catch {
      setSaveState("error");
    } finally {
      savingRef.current = false;
    }
  }

  function onSave() {
    if (savingRef.current || !isDirty) return;
    if (!token) {
      router.push("/signin?next=/draft");
      return;
    }
    if (savedId === null) {
      setNaming(true); // ask for a name on the first save
    } else {
      void persist(savedTitle ?? suggestedTitle(draft));
    }
  }

  const saveLabel =
    savedId === null ? "Save to documents" : isDirty ? "Save changes" : "Saved";
  const saveHint =
    saveState === "error"
      ? "Couldn't save — try again"
      : saveState === "saved" && !isDirty
        ? "Saved to your documents"
        : undefined;

  return (
    <div className="drafting-shell">
      <SiteHeader active="draft" />
      <AppBar
        mode={mode}
        onModeChange={setMode}
        onDownload={() => window.print()}
        docId={docId}
        onDocIdChange={pickDocId}
        onSave={onSave}
        saveState={saveState}
        saveLabel={saveLabel}
        saveDisabled={savedId !== null && !isDirty}
        saveHint={saveHint}
      />
      {loadError && (
        <p className="load-error" role="alert">
          {loadError}
        </p>
      )}
      <main className="workspace">
        {mode === "ai" ? (
          <ChatConsole
            draft={draft}
            onDraftChange={applyDraft}
            messages={messages}
            onMessagesChange={setMessages}
          />
        ) : docId === "mutual-nda" ? (
          <DraftingForm key={docId} data={nda} onChange={setNda} autoFocus />
        ) : (
          <GenericForm
            key={docId}
            doc={DOCUMENTS[docId]}
            value={generic}
            onChange={setGeneric}
            autoFocus
          />
        )}
        <div className="sheet-frame">
          <DocumentSheet docId={docId} nda={nda} generic={generic} />
        </div>
      </main>

      {naming && (
        <SaveNameDialog
          defaultName={suggestedTitle(draft)}
          onCancel={() => setNaming(false)}
          onConfirm={(name) => {
            setNaming(false);
            void persist(name);
          }}
        />
      )}
    </div>
  );
}

export default function DraftPage() {
  return (
    <Suspense fallback={null}>
      <DraftWorkspace />
    </Suspense>
  );
}
