import { describe, expect, it, vi } from "vitest";
import { ApiError, pollUntil, proxied, request } from "./aether";

const fetchReturning = (status: number, body: unknown) =>
  vi.fn(async () => new Response(body === null ? null : JSON.stringify(body), { status })) as unknown as typeof fetch;

describe("request", () => {
  it("prefixes the proxy and API version", async () => {
    const f = fetchReturning(200, { ok: 1 });
    await request("GET", "/workspaces", undefined, f);
    expect((f as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBe("/api/aether/api/v1/workspaces");
  });

  it("raises ApiError with the stable error shape", async () => {
    const f = fetchReturning(404, { error: { code: "not_found", message: "brand not found", request_id: "r1" } });
    await expect(request("GET", "/brands/x", undefined, f)).rejects.toMatchObject({
      status: 404,
      code: "not_found",
      message: "brand not found",
      requestId: "r1",
    });
  });

  it("raises on non-JSON proxy errors", async () => {
    const f = vi.fn(async () => new Response("Bad gateway", { status: 502 })) as unknown as typeof fetch;
    await expect(request("GET", "/x", undefined, f)).rejects.toBeInstanceOf(ApiError);
  });

  it("returns undefined for 204", async () => {
    expect(await request("POST", "/auth/logout", undefined, fetchReturning(204, null))).toBeUndefined();
  });
});

describe("pollUntil", () => {
  it("polls until done", async () => {
    let n = 0;
    const v = await pollUntil(async () => ++n, (x) => x >= 3, { sleep: async () => {} });
    expect(v).toBe(3);
  });

  it("times out", async () => {
    await expect(
      pollUntil(async () => 0, () => false, { timeoutMs: -1, sleep: async () => {} }),
    ).rejects.toThrow(/timed out/);
  });
});

describe("proxied", () => {
  it("maps API download urls to the proxy", () => {
    expect(proxied("/api/v1/exports/1/download")).toBe("/api/aether/api/v1/exports/1/download");
  });
});
