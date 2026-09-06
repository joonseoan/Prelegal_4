import type { NdaData } from "./nda";

/** Backend base URL. Build-time only; defaults to the local Docker setup. */
export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface ChatReply {
  reply: string;
  nda: NdaData;
}

/** POST the transcript + current NDA to the backend; get a reply + updated NDA. */
export async function postChat(
  messages: ChatMessage[],
  nda: NdaData,
  signal?: AbortSignal,
): Promise<ChatReply> {
  const res = await fetch(`${API_BASE}/ai/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ messages, nda }),
    signal,
  });
  if (!res.ok) {
    throw new Error(`chat request failed (${res.status})`);
  }
  return res.json();
}
