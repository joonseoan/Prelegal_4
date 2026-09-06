"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  type AuthSession,
  type AuthUser,
  fetchMe,
  signin,
  signout,
  signup,
} from "./api";

const TOKEN_KEY = "prelegal.token";

function readToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function writeToken(token: string | null): void {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* private mode / storage disabled — session just won't persist */
  }
}

interface AuthValue {
  user: AuthUser | null;
  token: string | null;
  /** False until the stored token has been checked against the server. */
  ready: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // Validate any stored token against the server before trusting it. Runs in
    // an async closure so no state is set synchronously from the effect body.
    void (async () => {
      const saved = readToken();
      if (saved) {
        try {
          const me = await fetchMe(saved);
          if (!cancelled) {
            setToken(saved);
            setUser(me);
          }
        } catch {
          if (!cancelled) writeToken(null);
        }
      } else {
        await Promise.resolve();
      }
      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const adopt = useCallback((session: AuthSession) => {
    writeToken(session.token);
    setToken(session.token);
    setUser({ id: session.id, email: session.email });
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => adopt(await signin(email, password)),
    [adopt],
  );

  const signUp = useCallback(
    async (email: string, password: string) => adopt(await signup(email, password)),
    [adopt],
  );

  const signOut = useCallback(() => {
    const current = readToken();
    if (current) void signout(current).catch(() => {});
    writeToken(null);
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, token, ready, signIn, signUp, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within an AuthProvider");
  return value;
}
