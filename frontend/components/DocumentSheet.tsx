import { DOCUMENTS, type DocId, type GenericDoc } from "@/lib/documents";
import type { NdaData } from "@/lib/nda";
import { GenericInstrument } from "./GenericInstrument";
import { Instrument } from "./Instrument";

interface DocumentSheetProps {
  docId: DocId;
  nda: NdaData;
  generic: GenericDoc;
}

/** Picks the renderer for the active document type. */
export function DocumentSheet({ docId, nda, generic }: DocumentSheetProps) {
  if (docId === "mutual-nda") return <Instrument data={nda} />;
  return <GenericInstrument doc={DOCUMENTS[docId]} value={generic} />;
}
