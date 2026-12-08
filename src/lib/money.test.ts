import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { add, allocate, formatMoney, money, parseMoney, subtract } from "./money";

describe("money", () => {
  it("rejects floats and bad codes", () => {
    expect(() => money(10.5, "NGN")).toThrow(/integer/);
    expect(() => money(10, "naira")).toThrow(/ISO 4217/);
  });

  it("adds and subtracts only within one currency", () => {
    expect(add(money(150, "NGN"), money(50, "NGN"))).toEqual({ minor: 200, currency: "NGN" });
    expect(subtract(money(150, "USD"), money(200, "USD")).minor).toBe(-50);
    expect(() => add(money(1, "NGN"), money(1, "USD"))).toThrow(/mismatch/);
  });

  it("allocates without losing a single minor unit", () => {
    const parts = allocate(money(100, "NGN"), [1, 1, 1]);
    expect(parts.map((p) => p.minor)).toEqual([34, 33, 33]);
    expect(allocate(money(-100, "USD"), [1, 1, 1]).map((p) => p.minor)).toEqual([-34, -33, -33]);
    expect(allocate(money(5, "USD"), [0, 1]).map((p) => p.minor)).toEqual([0, 5]);
  });

  it("parses decimal strings exactly", () => {
    expect(parseMoney("1,500.50", "NGN").minor).toBe(150050);
    expect(parseMoney("0.1", "USD").minor).toBe(10);
    expect(parseMoney("1200", "JPY").minor).toBe(1200);
    expect(parseMoney("1.234", "KWD").minor).toBe(1234);
    expect(() => parseMoney("1.234", "USD")).toThrow(/decimal places/);
    expect(() => parseMoney("abc", "USD")).toThrow(/Not an amount/);
  });

  it("formats for people", () => {
    expect(formatMoney(money(150050, "NGN"))).toMatch(/1,500\.50/);
    expect(formatMoney(money(-1200, "USD"), "en-US")).toBe("-$12.00");
    expect(formatMoney(money(5, "USD"), "en-US")).toBe("$0.05");
  });
});

describe("no floats for money in app code", () => {
  it("never multiplies or divides by 100 to convert currency", () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) walk(full);
        else if (/\.(ts|tsx)$/.test(e.name) && !e.name.endsWith(".test.ts") && e.name !== "money.ts") {
          const src = fs.readFileSync(full, "utf8");
          if (/(amount|price|cost|fee|total|budget)\w*\s*[*/]\s*100\b/i.test(src) || /parseFloat\(/.test(src)) {
            offenders.push(full);
          }
        }
      }
    };
    walk("src");
    expect(offenders).toEqual([]);
  });
});
