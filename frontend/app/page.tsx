"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

type Health = "checking" | "online" | "offline";

function PrelegalMark() {
  return (
    <svg
      className="splash-mark"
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
    <main className="splash">
      <PrelegalMark />
      <h1 className="splash-title">
        Pre<b>legal</b>
      </h1>
      <p className="splash-sub">
        Draft common legal agreements from vetted templates.
      </p>
      <Link href="/draft" className="splash-cta">
        Enter Prelegal
      </Link>
      <p className="splash-status" data-state={health}>
        backend: {health}
      </p>
    </main>
  );
}
