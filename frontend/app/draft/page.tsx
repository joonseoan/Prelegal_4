"use client";

import { useState } from "react";

import { AppBar, type DraftMode } from "@/components/AppBar";
import { ChatConsole } from "@/components/ChatConsole";
import { DraftingForm } from "@/components/DraftingForm";
import { Instrument } from "@/components/Instrument";
import type { ChatMessage } from "@/lib/api";
import { createEmptyNda } from "@/lib/nda";

export default function DraftPage() {
  const [data, setData] = useState(createEmptyNda);
  const [mode, setMode] = useState<DraftMode>("ai");
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  return (
    <>
      <AppBar
        mode={mode}
        onModeChange={setMode}
        onDownload={() => window.print()}
      />
      <main className="workspace">
        {mode === "ai" ? (
          <ChatConsole
            nda={data}
            onNdaChange={setData}
            messages={messages}
            onMessagesChange={setMessages}
          />
        ) : (
          <DraftingForm data={data} onChange={setData} />
        )}
        <div className="sheet-frame">
          <Instrument data={data} />
        </div>
      </main>
    </>
  );
}
