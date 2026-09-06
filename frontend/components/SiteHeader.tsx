"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "@/lib/auth";

interface SiteHeaderProps {
  /** Which nav item to mark as the current page. */
  active?: "draft" | "documents";
}

/** The shared top bar: wordmark, primary nav, and the account cluster. */
export function SiteHeader({ active }: SiteHeaderProps) {
  const { user, ready, signOut } = useAuth();
  const router = useRouter();

  const onSignOut = () => {
    signOut();
    router.replace("/signin");
  };

  return (
    <header className="site-header">
      <Link href="/" className="wordmark">
        Prelegal
      </Link>

      <nav className="site-nav" aria-label="Primary">
        <Link href="/draft" aria-current={active === "draft" ? "page" : undefined}>
          Draft
        </Link>
        <Link
          href="/documents"
          aria-current={active === "documents" ? "page" : undefined}
        >
          My documents
        </Link>
      </nav>

      <div className="header-actions">
        {ready && user ? (
          <span className="header-user">
            Signed in as <b>{user.email}</b>
            <button
              type="button"
              className="btn btn-quiet btn-sm"
              onClick={onSignOut}
            >
              Sign out
            </button>
          </span>
        ) : ready ? (
          <>
            <Link href="/signin" className="btn btn-quiet btn-sm">
              Sign in
            </Link>
            <Link href="/signup" className="btn btn-secondary btn-sm">
              Create account
            </Link>
          </>
        ) : null}
      </div>
    </header>
  );
}
