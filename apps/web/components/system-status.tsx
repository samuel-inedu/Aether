"use client";

import { useEffect, useState } from "react";
import { fetchReadiness, type ReadinessResult } from "@/lib/api-client/api";

const LABELS: Record<string, string> = {
  database: "PostgreSQL",
  pgvector: "pgvector",
  migrations: "Migrations",
  storage: "Asset storage",
  worker: "Background worker",
  renderer: "Export renderer",
};

export function SystemStatus() {
  const [state, setState] = useState<ReadinessResult | null>(null);

  useEffect(() => {
    let active = true;
    const load = () => fetchReadiness().then((r) => active && setState(r));
    load();
    const t = setInterval(load, 5000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, []);

  return (
    <section
      aria-labelledby="system-status-heading"
      className="rounded-2xl border border-line p-6"
      data-testid="system-status"
    >
      <div className="flex items-center justify-between">
        <h2 id="system-status-heading" className="text-sm font-medium uppercase tracking-widest text-muted">
          System status
        </h2>
        <span data-testid="overall-status" className="font-mono text-sm">
          {state === null
            ? "checking…"
            : state.kind === "unreachable"
              ? "API unreachable"
              : state.data.status}
        </span>
      </div>
      {state?.kind === "unreachable" && (
        <p className="mt-4 text-sm text-muted">
          Start the API with <code className="font-mono">make api</code>. ({state.error})
        </p>
      )}
      {state?.kind === "ok" && (
        <ul className="mt-4 divide-y divide-line">
          {Object.entries(state.data.checks).map(([name, check]) => (
            <li key={name} className="flex items-center justify-between py-2 text-sm">
              <span className="flex items-center gap-2">
                <span
                  aria-hidden
                  className={`h-2 w-2 rounded-full ${check.ok ? "bg-emerald-500" : "bg-amber-500"}`}
                />
                {LABELS[name] ?? name}
              </span>
              <span className="font-mono text-muted">
                {check.ok ? "ok" : "not ready"}
                {check.detail ? ` · ${check.detail}` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
