import type { DocId, GenericDoc } from "./documents";
import type { NdaData } from "./nda";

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

/** POST the transcript + current draft to the backend; get a reply + updated draft. */
export async function postChat(
  messages: ChatMessage[],
  draft: DraftState,
  signal?: AbortSignal,
): Promise<ChatReply> {
  const res = await fetch(`${API_BASE}/ai/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ messages, ...draft }),
    signal,
  });
  if (!res.ok) {
    throw new Error(`chat request failed (${res.status})`);
  }
  return res.json();
}
