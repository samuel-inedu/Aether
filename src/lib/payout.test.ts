import { describe, expect, it } from "vitest";
import { money } from "./money";
import { PayoutError, RecordedOnlyProvider } from "./payout";

const make = () => {
  let n = 0;
  return new RecordedOnlyProvider(() => `p${++n}`, () => new Date("2026-12-08T10:00:00Z"));
};
const input = { engagementId: "e1", payerId: "client", payeeId: "builder", amount: money(5000000, "NGN"), method: "bank transfer" };

describe("RecordedOnlyProvider", () => {
  it("never moves money", async () => {
    const p = make();
    expect(p.movesMoney).toBe(false);
    const rec = await p.record(input);
    expect(rec).toMatchObject({ id: "p1", status: "recorded", movesMoney: false, amount: { minor: 5000000, currency: "NGN" } });
  });

  it("validates what a person could get wrong", async () => {
    const p = make();
    await expect(p.record({ ...input, amount: money(0, "NGN") })).rejects.toThrow(PayoutError);
    await expect(p.record({ ...input, payeeId: "client" })).rejects.toThrow(/different/);
    await expect(p.record({ ...input, method: "  " })).rejects.toThrow(/how/);
    await expect(p.record({ ...input, amount: { minor: 1.5, currency: "NGN" } })).rejects.toThrow(/integer/);
  });

  it("only the payer confirms, once", async () => {
    const p = make();
    const rec = await p.record(input);
    await expect(p.confirm(rec.id, "builder")).rejects.toThrow(/client/);
    expect((await p.confirm(rec.id, "client")).status).toBe("confirmed_by_client");
    await expect(p.confirm(rec.id, "client")).rejects.toThrow(/confirmed_by_client/);
  });

  it("either party can void with a reason; others can't", async () => {
    const p = make();
    const rec = await p.record(input);
    await expect(p.void(rec.id, "stranger", "x")).rejects.toThrow(/parties/);
    await expect(p.void(rec.id, "builder", " ")).rejects.toThrow(/reason/);
    expect((await p.void(rec.id, "builder", "entered twice")).status).toBe("voided");
    await expect(p.void("nope", "client", "x")).rejects.toThrow(/not found/);
  });
});
