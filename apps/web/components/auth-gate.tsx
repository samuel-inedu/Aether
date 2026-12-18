"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, ApiError, type User } from "@/lib/api-client/aether";

const UserContext = createContext<User | null>(null);
export const useUser = () => useContext(UserContext);

/** Client-side session check; the API enforces auth and tenancy on every request regardless. */
export function AuthGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    api
      .me()
      .then(setUser)
      .catch((e: unknown) => {
        if (e instanceof ApiError && e.status === 401) router.replace("/login");
        else setFailed(e instanceof Error ? e.message : String(e));
      });
  }, [router]);

  if (failed) {
    return (
      <p role="alert" className="p-8 text-sm text-red-600">
        The API is unreachable ({failed}). Is it running? See <Link href="/">system status</Link>.
      </p>
    );
  }
  if (!user) return <p className="p-8 text-sm text-muted">Checking your session…</p>;
  return (
    <UserContext.Provider value={user}>
      <div className="flex flex-1 flex-col">
        <nav className="flex items-center justify-between border-b border-line px-6 py-3 text-sm">
          <Link href="/studio" className="font-mono text-xs uppercase tracking-[0.3em] text-accent">
            AETHER Studio
          </Link>
          <span className="flex items-center gap-4 text-muted">
            <span data-testid="current-user">{user.email}</span>
            <button
              type="button"
              className="underline"
              onClick={async () => {
                await api.logout();
                router.replace("/login");
              }}
            >
              Sign out
            </button>
          </span>
        </nav>
        {children}
      </div>
    </UserContext.Provider>
  );
}
