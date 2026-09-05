"use client";

import { useState } from "react";

import { AppBar } from "@/components/AppBar";
import { DraftingForm } from "@/components/DraftingForm";
import { Instrument } from "@/components/Instrument";
import { createEmptyNda } from "@/lib/nda";

export default function DraftPage() {
  const [data, setData] = useState(createEmptyNda);

  return (
    <>
      <AppBar onDownload={() => window.print()} />
      <main className="workspace">
        <DraftingForm data={data} onChange={setData} />
        <div className="sheet-frame">
          <Instrument data={data} />
        </div>
      </main>
    </>
  );
}
