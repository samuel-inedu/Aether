// Money is always integer minor units plus an ISO 4217 code. No floats, ever.

/** Minor-unit exponent per currency. Most use 2; listed ones differ. */
const EXPONENT: Record<string, number> = { JPY: 0, KRW: 0, XOF: 0, XAF: 0, BHD: 3, KWD: 3, OMR: 3, TND: 3 };

export interface Money {
  readonly minor: number;
  readonly currency: string;
}

function assertCurrency(code: string): void {
  if (!/^[A-Z]{3}$/.test(code)) throw new RangeError(`Not an ISO 4217 code: ${code}`);
}

function assertMinor(minor: number): void {
  if (!Number.isSafeInteger(minor)) throw new RangeError(`Minor units must be a safe integer, got ${minor}`);
}

export function money(minor: number, currency: string): Money {
  assertCurrency(currency);
  assertMinor(minor);
  return Object.freeze({ minor, currency });
}

export function exponentOf(currency: string): number {
  assertCurrency(currency);
  return EXPONENT[currency] ?? 2;
}

function sameCurrency(a: Money, b: Money): void {
  if (a.currency !== b.currency) throw new TypeError(`Currency mismatch: ${a.currency} vs ${b.currency}`);
}

export function add(a: Money, b: Money): Money {
  sameCurrency(a, b);
  return money(a.minor + b.minor, a.currency);
}

export function subtract(a: Money, b: Money): Money {
  sameCurrency(a, b);
  return money(a.minor - b.minor, a.currency);
}

/**
 * Splits an amount into parts by integer weights; leftover minor units go to the
 * earliest parts so the parts always sum exactly to the total.
 */
export function allocate(total: Money, weights: readonly number[]): Money[] {
  if (weights.length === 0 || weights.some((w) => !Number.isSafeInteger(w) || w < 0)) {
    throw new RangeError("Weights must be non-negative integers");
  }
  const sum = weights.reduce((s, w) => s + w, 0);
  if (sum === 0) throw new RangeError("Weights must not all be zero");
  const sign = total.minor < 0 ? -1 : 1;
  const abs = Math.abs(total.minor);
  const parts = weights.map((w) => Math.floor((abs * w) / sum));
  let rest = abs - parts.reduce((s, p) => s + p, 0);
  for (let i = 0; rest > 0; i = (i + 1) % parts.length) {
    if (weights[i]! > 0) {
      parts[i]! += 1;
      rest--;
    }
  }
  return parts.map((p) => money(sign * p, total.currency));
}

/** Parses a decimal string ("1500.50") into minor units without floating point. */
export function parseMoney(input: string, currency: string): Money {
  const exp = exponentOf(currency);
  const match = /^(-)?(\d+)(?:\.(\d+))?$/.exec(input.trim().replace(/,/g, ""));
  if (!match) throw new RangeError(`Not an amount: ${input}`);
  const [, neg, whole, frac = ""] = match;
  if (frac.length > exp) throw new RangeError(`${currency} allows ${exp} decimal places`);
  const minor = Number(BigInt(whole!) * 10n ** BigInt(exp) + BigInt(frac.padEnd(exp, "0") || "0"));
  return money(neg ? -minor : minor, currency);
}

/** Formats for display, e.g. ₦1,500.50 or $12.00. */
export function formatMoney(m: Money, locale = "en-NG"): string {
  const exp = exponentOf(m.currency);
  const negative = m.minor < 0;
  const digits = String(Math.abs(m.minor)).padStart(exp + 1, "0");
  const whole = digits.slice(0, digits.length - exp) || "0";
  const frac = exp ? digits.slice(-exp) : "";
  const parts = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: m.currency,
    minimumFractionDigits: exp,
    maximumFractionDigits: exp,
  }).formatToParts(0);
  const out = parts
    .map((p) => {
      if (p.type === "integer") return BigInt(whole).toLocaleString(locale);
      if (p.type === "fraction") return frac;
      return p.value;
    })
    .join("");
  return negative ? `-${out}` : out;
}
