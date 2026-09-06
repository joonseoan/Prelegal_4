import type { DocId, GenericDoc } from "./documents";
import { isDocId } from "./documents";
import { emptyParty, type NdaData } from "./nda";

/** Backend base URL. Build-time only; defaults to the local Docker setup. */
export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

/** The document being drafted: which type, plus both possible payloads. */
export interface DraftState {
  docId: DocId;
  nda: NdaData;
  generic: GenericDoc;
}

export interface ChatReply extends DraftState {
  reply: string;
}

/** Wire shape: `generic.values` is a `{token,value}[]` (strict Structured
 *  Outputs rejects an open map), while the app keeps it as a record. */
interface WireGeneric {
  values: { token: string; value: string }[];
  party1: GenericDoc["party1"];
  party2: GenericDoc["party2"];
}

const toWireGeneric = (g: GenericDoc): WireGeneric => ({
  values: Object.entries(g.values).map(([token, value]) => ({ token, value })),
  party1: g.party1,
  party2: g.party2,
});

const fromWireGeneric = (g: WireGeneric): GenericDoc => ({
  values: Object.fromEntries((g.values ?? []).map((v) => [v.token, v.value])),
  party1: g.party1 ?? emptyParty(),
  party2: g.party2 ?? emptyParty(),
});

/** POST the transcript + current draft to the backend; get a reply + updated draft. */
export async function postChat(
  messages: ChatMessage[],
  draft: DraftState,
  signal?: AbortSignal,
): Promise<ChatReply> {
  const res = await fetch(`${API_BASE}/ai/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      messages,
      docId: draft.docId,
      nda: draft.nda,
      generic: toWireGeneric(draft.generic),
    }),
    signal,
  });
  if (!res.ok) {
    throw new Error(`chat request failed (${res.status})`);
  }
  const data = await res.json();
  return {
    reply: data.reply,
    docId: isDocId(data.docId) ? data.docId : draft.docId,
    nda: data.nda,
    generic: fromWireGeneric(data.generic),
  };
}
