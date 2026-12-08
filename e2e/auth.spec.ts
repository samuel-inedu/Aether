import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";

const MAIL = process.env.MAIL_CATCHER_URL ?? "http://127.0.0.1:54324";
const SEED_PASSWORD = process.env.SEED_PASSWORD ?? "";

async function waitForTurnstile(page: Page) {
  await expect(page.locator('input[name="cf-turnstile-response"]').first()).not.toHaveValue("", { timeout: 20_000 });
}

async function confirmationLink(email: string): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const res = await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    const { messages = [] } = (await res.json()) as { messages?: { ID: string }[] };
    if (messages[0]) {
      const msg = (await (await fetch(`${MAIL}/api/v1/message/${messages[0].ID}`)).json()) as { HTML: string };
      const href = /href="([^"]+auth\/confirm[^"]+)"/.exec(msg.HTML)?.[1];
      if (href) return href.replace(/&amp;/g, "&");
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No confirmation email for ${email}`);
}

test.describe("sign up", () => {
  test("form is accessible and explains every mistake without losing input", async ({ page }) => {
    await page.goto("/sign-up");
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze()).violations).toEqual([]);

    await page.getByLabel("Your name").fill("Ada");
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByLabel("Password").fill("short");
    await waitForTurnstile(page);
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page.getByText("Enter an email address like name@example.com.")).toBeVisible();
    await expect(page.getByText("Use at least 10 characters.")).toBeVisible();
    await expect(page.getByText("You need to be 18 or older to join Aether.")).toBeVisible();
    await expect(page.getByLabel("Your name")).toHaveValue("Ada");
    await expect(page.getByLabel("Email")).toHaveValue("not-an-email");
    await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  });

  test("new member signs up, confirms by email, lands signed in, signs out", async ({ page }) => {
    const email = `e2e-${randomUUID().slice(0, 8)}@example.test`;
    await page.goto("/sign-up");
    await page.getByLabel("Your name").fill("E2E Tester");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("a long enough passphrase");
    await page.getByLabel("I am 18 or older.").check();
    await waitForTurnstile(page);
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
    await expect(page.getByText(email)).toBeVisible();

    await page.goto(await confirmationLink(email));
    await expect(page).toHaveURL("/");
    await expect(page.getByText("Signed in as E2E Tester.")).toBeVisible();

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByRole("link", { name: "Join" })).toBeVisible();
  });
});

test.describe("sign in", () => {
  test("wrong password gets a plain message and keeps the email", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill("member@seed.aether.test");
    await page.getByLabel("Password").fill("definitely-wrong-password");
    await waitForTurnstile(page);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert").filter({ hasText: /match/ })).toHaveText("That email and password don't match. Check both and try again.");
    await expect(page.getByLabel("Email")).toHaveValue("member@seed.aether.test");
  });

  test("seeded member signs in and returns to where they were going", async ({ page }) => {
    test.skip(!SEED_PASSWORD, "SEED_PASSWORD not set");
    await page.goto("/sign-in?next=/");
    await page.getByLabel("Email").fill("member@seed.aether.test");
    await page.getByLabel("Password").fill(SEED_PASSWORD);
    await waitForTurnstile(page);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Signed in as Test member.")).toBeVisible();
  });

  test("open redirects are refused", async ({ page }) => {
    test.skip(!SEED_PASSWORD, "SEED_PASSWORD not set");
    await page.goto("/sign-in?next=//evil.example");
    await page.getByLabel("Email").fill("builder@seed.aether.test");
    await page.getByLabel("Password").fill(SEED_PASSWORD);
    await waitForTurnstile(page);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL("/");
  });
});

test("broken or expired links explain what to do", async ({ page }) => {
  await page.goto("/auth/confirm?token_hash=nope&type=email");
  await expect(page.getByRole("heading", { name: "We couldn't sign you in" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
});
