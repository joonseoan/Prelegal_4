"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type Mode = "signin" | "signup";

const COPY: Record<Mode, { head: string; sub: string; cta: string; busy: string }> = {
  signin: {
    head: "Sign in",
    sub: "Pick up your saved drafts and keep working.",
    cta: "Sign in",
    busy: "Signing in…",
  },
  signup: {
    head: "Create your account",
    sub: "Save the documents you draft and come back to them anytime.",
    cta: "Create account",
    busy: "Creating account…",
  },
};

export function AuthForm({ mode }: { mode: Mode }) {
  const { signIn, signUp } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  // Only follow `next` when it is a local path ("/foo") — never "//host" or an
  // absolute URL, which router.push would treat as an external redirect.
  const requested = params.get("next") || "";
  const next =
    requested.startsWith("/") && !requested.startsWith("//")
      ? requested
      : "/draft";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const copy = COPY[mode];

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      await (mode === "signin" ? signIn : signUp)(email.trim(), password);
      router.push(next);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : "Something went wrong. Try again.";
      setError(message);
      setBusy(false);
    }
  }

  return (
    <div className="auth-card">
      <h1 className="auth-head">{copy.head}</h1>
      <p className="auth-sub">{copy.sub}</p>

      <form className="auth-form" onSubmit={onSubmit} noValidate>
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <div className="auth-field">
          <label htmlFor="auth-email">Email</label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="auth-field">
          <label htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            type="password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? copy.busy : copy.cta}
        </button>
      </form>

      <p className="auth-alt">
        {mode === "signin" ? (
          <>
            New here? <Link href="/signup">Create an account</Link>
          </>
        ) : (
          <>
            Already have an account? <Link href="/signin">Sign in</Link>
          </>
        )}
      </p>
    </div>
  );
}
