// Typed client for the AETHER API. Requests go through the Next.js rewrite at /api/aether,
// so the browser never needs CORS or the backend URL. Types mirror packages/contracts/openapi.json.

export type CheckResult = { ok: boolean; detail: string | null };

export type Readiness = {
  status: "ready" | "degraded";
  version: string;
  checks: Record<string, CheckResult>;
};

export const API_BASE = "/api/aether";

export function isReadiness(value: unknown): value is Readiness {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    (v.status === "ready" || v.status === "degraded") &&
    typeof v.version === "string" &&
    typeof v.checks === "object" &&
    v.checks !== null
  );
}

export type ReadinessResult =
  | { kind: "ok"; data: Readiness }
  | { kind: "unreachable"; error: string };

/** Readiness returns 503 with a valid body when degraded, so parse the body regardless. */
export async function fetchReadiness(
  fetchImpl: typeof fetch = fetch,
): Promise<ReadinessResult> {
  try {
    const res = await fetchImpl(`${API_BASE}/health/ready`, { cache: "no-store" });
    const body: unknown = await res.json().catch(() => null);
    if (isReadiness(body)) return { kind: "ok", data: body };
    return { kind: "unreachable", error: `Unexpected response (HTTP ${res.status})` };
  } catch (err) {
    return { kind: "unreachable", error: err instanceof Error ? err.message : String(err) };
  }
}
