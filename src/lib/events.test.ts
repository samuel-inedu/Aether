import { describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import { EVENT_NAMES, toEventRow, track, type EventRow } from "./events";

const spec = fs.readFileSync("docs/MASTER_SPEC.md", "utf8");
const migration = fs.readFileSync("supabase/migrations/20261208000100_foundation.sql", "utf8");

describe("event names", () => {
  it("match every name in spec section 14A", () => {
    const section = spec.split("### 14A.")[1]!.split("\n---")[0]!;
    const paragraph = section.split("Define time windows")[0]!;
    const fromSpec = [...paragraph.matchAll(/`([a-z_]+)`/g)].map((m) => m[1]);
    expect([...EVENT_NAMES].sort()).toEqual([...new Set(fromSpec)].sort());
  });

  it("match the database enum", () => {
    const enumBody = migration.split("create type public.event_name as enum (")[1]!.split(");")[0]!;
    const fromDb = [...enumBody.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
    expect(fromDb).toEqual([...EVENT_NAMES]);
  });
});

describe("toEventRow", () => {
  it("maps subject and defaults properties", () => {
    expect(toEventRow({ name: "signup", actorId: "u1", subject: { type: "profile", id: "u1" } })).toEqual({
      name: "signup",
      actor_id: "u1",
      subject_type: "profile",
      subject_id: "u1",
      properties: {},
    });
  });

  it("requires integer minor units and an ISO code on ai_call", () => {
    const base = { provider: "x", model: "m", purpose: "check" };
    expect(() =>
      toEventRow({ name: "ai_call", actorId: "u", properties: { ...base, cost_minor: 1.5, currency: "USD" } }),
    ).toThrow(/integer/);
    expect(() =>
      toEventRow({ name: "ai_call", actorId: "u", properties: { ...base, cost_minor: 2, currency: "usd" } }),
    ).toThrow(/ISO 4217/);
    expect(
      toEventRow({ name: "ai_call", actorId: "u", properties: { ...base, cost_minor: 2, currency: "USD" } }).properties,
    ).toMatchObject({ cost_minor: 2, currency: "USD" });
  });
});

describe("track", () => {
  const sink = (result: { error: { message: string } | null } | Error) => {
    const insert = vi.fn((row: EventRow) => {
      void row;
      return result instanceof Error ? Promise.reject(result) : Promise.resolve(result);
    });
    return { client: { from: () => ({ insert }) }, insert };
  };

  it("inserts the row and reports success", async () => {
    const { client, insert } = sink({ error: null });
    await expect(track(client, { name: "check_run", actorId: "u" })).resolves.toBe(true);
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ name: "check_run", actor_id: "u" }));
  });

  it("never throws when the insert fails", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(track(sink({ error: { message: "rls" } }).client, { name: "signup", actorId: "u" })).resolves.toBe(false);
    await expect(track(sink(new Error("offline")).client, { name: "signup", actorId: "u" })).resolves.toBe(false);
    spy.mockRestore();
  });
});
