"use client";

import { useState } from "react";

import { AppBar, type DraftMode } from "@/components/AppBar";
import { ChatConsole } from "@/components/ChatConsole";
import { DocumentSheet } from "@/components/DocumentSheet";
import { DraftingForm } from "@/components/DraftingForm";
import { GenericForm } from "@/components/GenericForm";
import type { ChatMessage, DraftState } from "@/lib/api";
import {
  DOCUMENTS,
  type DocId,
  emptyGenericDoc,
} from "@/lib/documents";
import { createEmptyNda } from "@/lib/nda";

export default function DraftPage() {
  const [docId, setDocId] = useState<DocId>("mutual-nda");
  const [nda, setNda] = useState(createEmptyNda);
  const [generic, setGeneric] = useState(emptyGenericDoc);
  const [mode, setMode] = useState<DraftMode>("ai");
  const [messages, setMessages] = useState<ChatMessage[]>([]);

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

  return (
    <>
      <AppBar
        mode={mode}
        onModeChange={setMode}
        onDownload={() => window.print()}
        docId={docId}
        onDocIdChange={pickDocId}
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
    </>
  );
}
