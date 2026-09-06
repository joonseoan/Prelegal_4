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

// --------------------------------------------------------------------------- //
// Auth + document library (PL-7). Sessions are an opaque bearer token minted by
// /auth/signup and /auth/signin; every /documents call carries it.
// --------------------------------------------------------------------------- //

export interface AuthUser {
  id: number;
  email: string;
}

export interface AuthSession extends AuthUser {
  token: string;
}

/** The drafter state we snapshot into a saved document. */
export interface DocumentPayload {
  nda: NdaData;
  generic: GenericDoc;
}

export interface DocumentSummary {
  id: number;
  docId: DocId;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentDetail extends DocumentSummary {
  payload: DocumentPayload;
}

/** A failed API call; `status` is the HTTP code (0 if the request never landed). */
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(
  path: string,
  init: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...rest,
      headers: {
        ...(rest.body ? { "content-type": "application/json" } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });
  } catch {
    throw new ApiError(0, "Can't reach the server.");
  }
  if (!res.ok) {
    const detail = await res
      .json()
      .then((d) => {
        // FastAPI sends a string `detail` for our HTTPExceptions, but a list of
        // {loc, msg, type} for 422 request-validation errors.
        if (typeof d?.detail === "string") return d.detail;
        if (Array.isArray(d?.detail) && d.detail[0]?.msg) {
          return String(d.detail[0].msg).replace(/^(Value error|Assertion failed), /, "");
        }
        return null;
      })
      .catch(() => null);
    throw new ApiError(res.status, detail ?? `Request failed (${res.status}).`);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

export function signup(email: string, password: string): Promise<AuthSession> {
  return request("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function signin(email: string, password: string): Promise<AuthSession> {
  return request("/auth/signin", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function fetchMe(token: string): Promise<AuthUser> {
  return request("/auth/me", { token });
}

export function signout(token: string): Promise<void> {
  return request("/auth/signout", { method: "POST", token });
}

interface WireSummary {
  id: number;
  doc_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

const fromWireSummary = (d: WireSummary): DocumentSummary => ({
  id: d.id,
  docId: isDocId(d.doc_id) ? d.doc_id : "mutual-nda",
  title: d.title,
  createdAt: d.created_at,
  updatedAt: d.updated_at,
});

interface DocumentInput {
  docId: DocId;
  title: string;
  payload: DocumentPayload;
}

const toWireDocument = (doc: DocumentInput) => ({
  doc_id: doc.docId,
  title: doc.title,
  payload: doc.payload,
});

/** Create a new saved document (first save of a draft). */
export async function saveDocument(
  token: string,
  doc: DocumentInput,
): Promise<DocumentSummary> {
  const wire = await request<WireSummary>("/documents", {
    method: "POST",
    token,
    body: JSON.stringify(toWireDocument(doc)),
  });
  return fromWireSummary(wire);
}

/** Replace an existing saved document in place (a re-save of the same draft). */
export async function updateDocument(
  token: string,
  id: number,
  doc: DocumentInput,
): Promise<DocumentSummary> {
  const wire = await request<WireSummary>(`/documents/${id}`, {
    method: "PUT",
    token,
    body: JSON.stringify(toWireDocument(doc)),
  });
  return fromWireSummary(wire);
}

export async function listDocuments(token: string): Promise<DocumentSummary[]> {
  const wire = await request<WireSummary[]>("/documents", { token });
  return wire.map(fromWireSummary);
}

export async function getDocument(
  token: string,
  id: number,
): Promise<DocumentDetail> {
  const wire = await request<WireSummary & { payload: DocumentPayload }>(
    `/documents/${id}`,
    { token },
  );
  return { ...fromWireSummary(wire), payload: wire.payload };
}

export function deleteDocument(token: string, id: number): Promise<void> {
  return request(`/documents/${id}`, { method: "DELETE", token });
}

/** POST the transcript + current draft to the backend; get a reply + updated draft. */
export async function postChat(
  messages: ChatMessage[],
  draft: DraftState,
  signal?: AbortSignal,
): Promise<ChatReply> {
  const data = await request<{
    reply: string;
    docId: string;
    nda: NdaData;
    generic: WireGeneric;
  }>("/ai/chat", {
    method: "POST",
    signal,
    body: JSON.stringify({
      messages,
      docId: draft.docId,
      nda: draft.nda,
      generic: toWireGeneric(draft.generic),
    }),
  });
  return {
    reply: data.reply,
    docId: isDocId(data.docId) ? data.docId : draft.docId,
    nda: data.nda,
    generic: fromWireGeneric(data.generic),
  };
}
