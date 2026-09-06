"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

import { AppBar, type DraftMode, type SaveState } from "@/components/AppBar";
import { ChatConsole } from "@/components/ChatConsole";
import { DocumentSheet } from "@/components/DocumentSheet";
import { DraftingForm } from "@/components/DraftingForm";
import { GenericForm } from "@/components/GenericForm";
import { SiteHeader } from "@/components/SiteHeader";
import { type ChatMessage, type DraftState, getDocument, saveDocument } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { DOCUMENTS, type DocId, emptyGenericDoc } from "@/lib/documents";
import { createEmptyNda } from "@/lib/nda";

function draftTitle(state: DraftState): string {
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
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveHint, setSaveHint] = useState<string | undefined>();

  const draft: DraftState = { docId, nda, generic };
  const applyDraft = (next: DraftState) => {
    setDocId(next.docId);
    setNda(next.nda);
    setGeneric(next.generic);
  };

  /** Switching type by hand starts that document from scratch. */
  const pickDocId = (next: DocId) => {
    setDocId(next);
    setGeneric(emptyGenericDoc());
    if (next === "mutual-nda") setNda(createEmptyNda());
  };

  // Load a saved document when arriving from the history view (?doc=<id>).
  const loadedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!loadId || !token || loadedRef.current === loadId) return;
    loadedRef.current = loadId;
    let cancelled = false;
    getDocument(token, Number(loadId))
      .then((doc) => {
        if (cancelled) return;
        setDocId(doc.docId);
        setNda(doc.payload.nda ?? createEmptyNda());
        setGeneric(doc.payload.generic ?? emptyGenericDoc());
        setMode("manual");
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [loadId, token]);

  async function onSave() {
    if (!token) {
      router.push("/signin?next=/draft");
      return;
    }
    setSaveState("saving");
    setSaveHint(undefined);
    try {
      await saveDocument(token, {
        docId,
        title: draftTitle(draft),
        payload: { nda, generic },
      });
      setSaveState("saved");
      setSaveHint("Saved to your documents");
    } catch {
      setSaveState("error");
      setSaveHint("Couldn't save — try again");
    }
  }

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
        saveHint={saveHint}
      />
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
