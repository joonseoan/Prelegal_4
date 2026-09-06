"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { SiteHeader } from "@/components/SiteHeader";
import {
  type DocumentSummary,
  deleteDocument,
  listDocuments,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { DOCUMENTS } from "@/lib/documents";

type Load = "loading" | "ready" | "error";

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

  useEffect(() => {
    if (ready && !user) router.replace("/signin?next=/documents");
  }, [ready, user, router]);

  // Used by the retry button and after a delete — both event handlers, so
  // setting state here is fine.
  const refresh = useCallback(async () => {
    if (!token) return;
    setLoad("loading");
    try {
      setDocs(await listDocuments(token));
      setLoad("ready");
    } catch {
      setLoad("error");
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    listDocuments(token)
      .then((rows) => {
        if (cancelled) return;
        setDocs(rows);
        setLoad("ready");
      })
      .catch(() => {
        if (!cancelled) setLoad("error");
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function onDelete(id: number) {
    if (!token) return;
    await deleteDocument(token, id).catch(() => {});
    void refresh();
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
                      <span>{formatDate(doc.createdAt)}</span>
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
