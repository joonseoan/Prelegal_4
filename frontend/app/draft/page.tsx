"use client";

import { useState } from "react";

import { AppBar, type DraftMode } from "@/components/AppBar";
import { ChatConsole } from "@/components/ChatConsole";
import { DraftingForm } from "@/components/DraftingForm";
import { Instrument } from "@/components/Instrument";
import { createEmptyNda } from "@/lib/nda";

export default function DraftPage() {
  const [data, setData] = useState(createEmptyNda);
  const [mode, setMode] = useState<DraftMode>("ai");

  return (
    <>
      <AppBar
        mode={mode}
        onModeChange={setMode}
        onDownload={() => window.print()}
      />
      <main className="workspace">
        {mode === "ai" ? (
          <ChatConsole nda={data} onNdaChange={setData} />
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
