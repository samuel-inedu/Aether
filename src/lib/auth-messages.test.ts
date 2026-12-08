import { describe, expect, it } from "vitest";
import { authMessage } from "./auth-messages";

describe("authMessage", () => {
  it("speaks plainly about common failures", () => {
    expect(authMessage({ code: "invalid_credentials" })).toMatch(/don't match/);
    expect(authMessage({ message: "Email not confirmed" })).toMatch(/Confirm your email/);
    expect(authMessage({ code: "weak_password" })).toMatch(/10 characters/);
    expect(authMessage({ status: 429 })).toMatch(/Wait a minute/);
    expect(authMessage({ code: "captcha_failed" })).toMatch(/human/);
  });

  it("never says whether an account exists", () => {
    expect(authMessage({ code: "user_already_exists" })).not.toMatch(/already|exists|taken/i);
  });

  it("falls back to an honest generic line", () => {
    expect(authMessage({ message: "boom" })).toMatch(/our side/);
    expect(authMessage(null)).toBe("");
  });
});
