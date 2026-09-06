"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { SiteHeader } from "@/components/SiteHeader";
import {
  type DocumentSummary,
  deleteDocument,
  listDocuments,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { DOCUMENTS } from "@/lib/documents";

type Load = "loading" | "ready" | "error";

/** Shared list loader for the mount effect and the retry button. Module-level so
 *  it holds no component state directly; the caller passes the setters. */
async function loadDocuments(
  token: string,
  setDocs: (docs: DocumentSummary[]) => void,
  setLoad: (load: Load) => void,
  alive: () => boolean = () => true,
): Promise<void> {
  setLoad("loading");
  try {
    const rows = await listDocuments(token);
    if (alive()) {
      setDocs(rows);
      setLoad("ready");
    }
  } catch {
    if (alive()) setLoad("error");
  }
}

function formatDate(raw: string): string {
  // SQLite `datetime('now')` gives "YYYY-MM-DD HH:MM:SS" in UTC.
  const date = new Date(raw.replace(" ", "T") + "Z");
  return Number.isNaN(date.getTime())
    ? raw
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

export default function DocumentsPage() {
  const { user, token, ready } = useAuth();
  const router = useRouter();
  const [docs, setDocs] = useState<DocumentSummary[]>([]);
  const [load, setLoad] = useState<Load>("loading");
  const [actionError, setActionError] = useState<string | null>(null);

  // Only auto-bounce visitors who arrive without a session. Signing out *here*
  // is handled by SiteHeader's own redirect, so this must not also fire then.
  const wasAuthed = useRef(false);
  useEffect(() => {
    if (user) wasAuthed.current = true;
  }, [user]);
  useEffect(() => {
    if (ready && !user && !wasAuthed.current) {
      router.replace("/signin?next=/documents");
    }
  }, [ready, user, router]);

  const refresh = useCallback(() => {
    setActionError(null);
    if (token) void loadDocuments(token, setDocs, setLoad);
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    void loadDocuments(token, setDocs, setLoad, () => !cancelled);
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function onDelete(id: number) {
    if (!token) return;
    setActionError(null);
    try {
      await deleteDocument(token, id);
      refresh();
    } catch {
      setActionError("Couldn't delete that document. Try again.");
    }
  }

  return (
    <>
      <SiteHeader active="documents" />
      <div className="page-scroll">
        <div className="docket">
          <div className="docket-head">
            <h1>My documents</h1>
            {load === "ready" && docs.length > 0 && (
              <span className="docket-count">
                {docs.length} {docs.length === 1 ? "document" : "documents"}
              </span>
            )}
          </div>

          {actionError && (
            <p className="docket-status" role="alert">
              {actionError}
            </p>
          )}

          {!ready || (ready && !user) ? (
            <p className="docket-status">Redirecting to sign in…</p>
          ) : load === "loading" ? (
            <p className="docket-status">Loading your documents…</p>
          ) : load === "error" ? (
            <p className="docket-status">
              Couldn&rsquo;t load your documents.{" "}
              <button type="button" className="chat-retry" onClick={refresh}>
                Try again
              </button>
            </p>
          ) : docs.length === 0 ? (
            <div className="docket-empty">
              <p>No documents yet. Save a draft and it shows up here.</p>
              <Link href="/draft" className="btn btn-primary">
                Start drafting
              </Link>
            </div>
          ) : (
            <ul className="docket-list">
              {docs.map((doc) => (
                <li key={doc.id} className="docket-row">
                  <div className="docket-main">
                    <button
                      type="button"
                      className="docket-title"
                      onClick={() => router.push(`/draft?doc=${doc.id}`)}
                    >
                      {doc.title}
                    </button>
                    <div className="docket-meta">
                      <span className="docket-tag">
                        {DOCUMENTS[doc.docId]?.name ?? doc.docId}
                      </span>
                      <span>{formatDate(doc.updatedAt)}</span>
                    </div>
                  </div>
                  <div className="docket-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => router.push(`/draft?doc=${doc.id}`)}
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      className="btn btn-quiet btn-sm"
                      onClick={() => onDelete(doc.id)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
