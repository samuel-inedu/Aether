// Phase 1 records payments and never moves money (spec 10, 15).
// A real provider (Phase 2) implements the same interface behind an explicit decision.
import { type Money, money } from "./money";

export type PayoutStatus = "recorded" | "confirmed_by_client" | "disputed" | "voided";

export interface PayoutRecord {
  id: string;
  engagementId: string;
  payerId: string;
  payeeId: string;
  amount: Money;
  method: string; // how they paid outside Aether, e.g. "bank transfer"
  note?: string;
  status: PayoutStatus;
  recordedAt: Date;
  movesMoney: false;
}

export interface RecordPaymentInput {
  engagementId: string;
  payerId: string;
  payeeId: string;
  amount: Money;
  method: string;
  note?: string;
}

export interface PayoutProvider {
  readonly name: string;
  /** True only for providers that actually transfer funds. */
  readonly movesMoney: boolean;
  record(input: RecordPaymentInput): Promise<PayoutRecord>;
  confirm(id: string, byUserId: string): Promise<PayoutRecord>;
  void(id: string, byUserId: string, reason: string): Promise<PayoutRecord>;
}

export class PayoutError extends Error {}

/** Keeps a ledger of payments made outside Aether. Never touches money. */
export class RecordedOnlyProvider implements PayoutProvider {
  readonly name = "recorded-only";
  readonly movesMoney = false;
  private readonly records = new Map<string, PayoutRecord>();

  constructor(
    private readonly newId: () => string = () => crypto.randomUUID(),
    private readonly now: () => Date = () => new Date(),
  ) {}

  async record(input: RecordPaymentInput): Promise<PayoutRecord> {
    const amount = money(input.amount.minor, input.amount.currency); // re-validates
    if (amount.minor <= 0) throw new PayoutError("Amount must be more than zero.");
    if (input.payerId === input.payeeId) throw new PayoutError("Payer and payee must be different people.");
    if (!input.method.trim()) throw new PayoutError("Say how the payment was made.");
    const rec: PayoutRecord = {
      id: this.newId(),
      engagementId: input.engagementId,
      payerId: input.payerId,
      payeeId: input.payeeId,
      amount,
      method: input.method.trim(),
      note: input.note?.trim() || undefined,
      status: "recorded",
      recordedAt: this.now(),
      movesMoney: false,
    };
    this.records.set(rec.id, rec);
    return rec;
  }

  async confirm(id: string, byUserId: string): Promise<PayoutRecord> {
    const rec = this.get(id);
    if (byUserId !== rec.payerId) throw new PayoutError("Only the client who paid can confirm.");
    if (rec.status !== "recorded") throw new PayoutError(`Can't confirm a ${rec.status} payment.`);
    return this.update(rec, { status: "confirmed_by_client" });
  }

  async void(id: string, byUserId: string, reason: string): Promise<PayoutRecord> {
    const rec = this.get(id);
    if (byUserId !== rec.payerId && byUserId !== rec.payeeId) throw new PayoutError("Only the two parties can void.");
    if (!reason.trim()) throw new PayoutError("Give a reason.");
    if (rec.status === "voided") throw new PayoutError("Already voided.");
    return this.update(rec, { status: "voided", note: reason.trim() });
  }

  private get(id: string): PayoutRecord {
    const rec = this.records.get(id);
    if (!rec) throw new PayoutError("Payment not found.");
    return rec;
  }

  private update(rec: PayoutRecord, patch: Partial<PayoutRecord>): PayoutRecord {
    const next = { ...rec, ...patch };
    this.records.set(rec.id, next);
    return next;
  }
}
