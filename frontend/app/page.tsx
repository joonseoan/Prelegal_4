"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { SiteHeader } from "@/components/SiteHeader";
import { API_BASE } from "@/lib/api";

type Health = "checking" | "online" | "offline";

function PrelegalMark() {
  return (
    <svg
      className="spec-mark"
      viewBox="0 0 64 64"
      role="img"
      aria-label="Prelegal"
    >
      <circle
        cx="32"
        cy="32"
        r="30"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M24 46V18h11a9 9 0 0 1 0 18H24"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="43" cy="45" r="3.5" fill="var(--accent-yellow)" />
    </svg>
  );
}

export default function Home() {
  const [health, setHealth] = useState<Health>("checking");

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/health`)
      .then((res) => {
        if (!cancelled) setHealth(res.ok ? "online" : "offline");
      })
      .catch(() => {
        if (!cancelled) setHealth("offline");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <SiteHeader />
      <main className="landing">
        <div className="landing-copy">
          <h1 className="landing-head">
            A finished first draft before the meter starts running.
          </h1>
          <p className="landing-sub">
            Prelegal turns a short conversation into a complete Common Paper
            agreement — a mutual NDA, an AI addendum, a design partner agreement,
            or an SLA — so you hand your lawyer a marked-up draft instead of a
            blank page.
          </p>
          <div className="landing-actions">
            <Link href="/draft" className="btn btn-primary">
              Start drafting
            </Link>
            <span className="landing-signin">
              Already have an account? <Link href="/signin">Sign in</Link>
            </span>
          </div>
          <p className="landing-status" data-state={health}>
            backend: {health}
          </p>
        </div>

        <aside className="landing-specimen" aria-hidden="true">
          <h2>From the Mutual NDA cover page</h2>
          <p>
            The Confidential Information may be used only for{" "}
            <span className="spec-slot">the purpose</span>.
          </p>
          <p>
            This MNDA starts on <span className="spec-slot">the effective date</span>{" "}
            and each party protects the other&rsquo;s Confidential Information for{" "}
            <span className="spec-slot">the term of confidentiality</span>.
          </p>
          <p>
            Governing law: <span className="spec-slot">state</span>. Courts in{" "}
            <span className="spec-slot">county, state</span>.
          </p>
          <PrelegalMark />
        </aside>
      </main>
    </>
  );
}
