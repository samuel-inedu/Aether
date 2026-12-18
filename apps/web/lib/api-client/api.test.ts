import { describe, expect, it, vi } from "vitest";
import { fetchReadiness, isReadiness } from "./api";

const ready = {
  status: "ready",
  version: "0.1.0",
  checks: { database: { ok: true, detail: null } },
};

function mockFetch(status: number, body: unknown): typeof fetch {
  return vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
}

describe("isReadiness", () => {
  it("accepts a valid payload", () => expect(isReadiness(ready)).toBe(true));
  it("rejects malformed payloads", () => {
    expect(isReadiness(null)).toBe(false);
    expect(isReadiness({ status: "maybe", version: "1", checks: {} })).toBe(false);
    expect(isReadiness({ status: "ready", version: 1, checks: {} })).toBe(false);
  });
});

describe("fetchReadiness", () => {
  it("returns data on 200", async () => {
    const r = await fetchReadiness(mockFetch(200, ready));
    expect(r).toEqual({ kind: "ok", data: ready });
  });

  it("still parses a degraded 503 body", async () => {
    const degraded = { ...ready, status: "degraded" };
    const r = await fetchReadiness(mockFetch(503, degraded));
    expect(r.kind).toBe("ok");
  });

  it("reports unreachable on proxy error pages", async () => {
    const f = vi.fn(async () => new Response("Bad gateway", { status: 502 })) as unknown as typeof fetch;
    expect(await fetchReadiness(f)).toEqual({
      kind: "unreachable",
      error: "Unexpected response (HTTP 502)",
    });
  });

  it("reports unreachable on network failure", async () => {
    const f = vi.fn(async () => {
      throw new TypeError("fetch failed");
    }) as unknown as typeof fetch;
    expect(await fetchReadiness(f)).toEqual({ kind: "unreachable", error: "fetch failed" });
  });
});
