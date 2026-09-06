"use client";

import { useState } from "react";

import { AppBar } from "@/components/AppBar";
import { ChatConsole } from "@/components/ChatConsole";
import { Instrument } from "@/components/Instrument";
import { createEmptyNda } from "@/lib/nda";

export default function DraftPage() {
  const [data, setData] = useState(createEmptyNda);

  return (
    <>
      <AppBar onDownload={() => window.print()} />
      <main className="workspace">
        <ChatConsole nda={data} onNdaChange={setData} />
        <div className="sheet-frame">
          <Instrument data={data} />
        </div>
      </main>
    </>
  );
}
