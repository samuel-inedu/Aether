import { expect, test, type Page } from "@playwright/test";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";

const PASSWORD = "e2e password 123";
const HEADLINE = "Gentle care for reactive skin";

async function register(page: Page, email: string) {
  await page.goto("/login");
  await page.getByRole("button", { name: "New here? Create an account" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/studio$/);
  await expect(page.getByTestId("current-user")).toHaveText(email);
}

const uniqueEmail = (tag: string) => `${tag}-${Date.now()}-${Math.random().toString(16).slice(2, 6)}@example.test`;

test("M0 thin path: workspace → brand → profile v1 → social post → editor → PNG export", async ({ page }) => {
  await register(page, uniqueEmail("founder"));

  // Workspace
  await page.getByLabel("Workspace name").fill("Lumen Studio");
  await page.getByRole("button", { name: "Create workspace" }).click();

  // Brand with manually entered colours and catalog fonts
  const form = page.getByRole("form", { name: "Create brand" });
  await form.getByLabel("Brand name").fill("Lumen Skin");
  await form.getByLabel("Primary colour", { exact: true }).fill("#3E6B5C");
  await form.getByLabel("Display font").selectOption("Fraunces");
  await form.getByRole("button", { name: "Create brand" }).click();

  // Brand Profile v1
  await expect(page.getByRole("heading", { name: "Lumen Skin" })).toBeVisible();
  await expect(page.getByTestId("profile-version")).toHaveText("v1");
  await expect(page.getByRole("list", { name: "Colour tokens" })).toContainText("#3E6B5C");

  // Correction creates v2 (immutable versions)
  await page.getByRole("button", { name: "Correct profile" }).click();
  const correction = page.getByRole("group", { name: "Profile correction" });
  await correction.getByLabel("Text colour", { exact: true }).fill("#102030");
  await correction.getByRole("button", { name: "Save as new version" }).click();
  await expect(page.getByTestId("profile-version")).toHaveText("v2");

  // Request a social post → worker composes it
  const post = page.getByRole("form", { name: "Request social post" });
  await post.getByLabel("Headline").fill(HEADLINE);
  await post.getByLabel("Body (optional)").fill("Fragrance-free, dermatologist tested.");
  await post.getByLabel("Call to action (optional)").fill("Shop now");
  await post.getByRole("button", { name: "Generate design" }).click();

  await expect(page).toHaveURL(/\/studio\/projects\//);
  const canvas = page.getByTestId("design-canvas");
  await expect(canvas).toHaveAttribute("data-state", "ready");
  await expect(page.getByTestId("project-status")).toHaveText("ready");

  // Editable, real text (not pixels): the headline words are SVG <text> nodes.
  const texts = await canvas.locator("svg text").allTextContents();
  expect(texts.join(" ").replace(/\s+/g, " ")).toContain("Gentle care");
  expect(texts).toContain("Lumen Skin");
  expect(await canvas.locator("svg image").count()).toBe(0); // image generation disabled

  // Export PNG through the worker + Node renderer, then download it.
  await page.getByRole("button", { name: "Export PNG" }).click();
  const link = page.getByTestId("download-link");
  await expect(link).toBeVisible();
  const href = await link.getAttribute("href");
  const res = await page.request.get(href!);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("image/png");
  const exported = PNG.sync.read(await res.body());
  expect([exported.width, exported.height]).toEqual([1080, 1080]);

  // Editor/export parity: rasterise the editor's SVG in Chromium at 1:1 with the same font files
  // and compare with the exported PNG. Text anti-aliasing differs between engines, so allow a
  // small fraction of differing pixels; a layout or line-break difference fails by a wide margin.
  const svg = await canvas.locator("svg").evaluate((el) => el.outerHTML);
  const origin = new URL(page.url()).origin;
  const css = await page.evaluate(() =>
    Array.from(document.querySelectorAll("style[data-aether-fonts]")).map((s) => s.textContent).join("\n"),
  );
  const parity = await page.context().newPage();
  await parity.setViewportSize({ width: 1080, height: 1080 });
  await parity.goto(`${origin}/login`); // same origin so font URLs resolve
  await parity.setContent(
    `<!doctype html><style>html,body{margin:0}${css}</style>${svg.replace(/^<svg /, '<svg style="display:block" ')}`,
  );
  await parity.evaluate(async () => {
    await document.fonts.ready;
  });
  const editorPng = PNG.sync.read(await parity.screenshot({ clip: { x: 0, y: 0, width: 1080, height: 1080 } }));
  const diff = pixelmatch(editorPng.data, exported.data, undefined, 1080, 1080, { threshold: 0.2 });
  const ratio = diff / (1080 * 1080);
  console.log(`editor/export pixel mismatch: ${(ratio * 100).toFixed(3)}%`);
  expect(ratio).toBeLessThan(0.02);
  // Negative control: the same metric must clearly detect a missing layer. Blank out the text
  // and accent rows of the editor image (keep the background colour) and compare again.
  const blanked = PNG.sync.read(PNG.sync.write(editorPng));
  const [r, g, b] = [editorPng.data[0], editorPng.data[1], editorPng.data[2]];
  for (let i = 0; i < blanked.data.length; i += 4) {
    blanked.data[i] = r; blanked.data[i + 1] = g; blanked.data[i + 2] = b; blanked.data[i + 3] = 255;
  }
  const controlRatio = pixelmatch(blanked.data, exported.data, undefined, 1080, 1080, { threshold: 0.2 }) / (1080 * 1080);
  console.log(`negative control mismatch: ${(controlRatio * 100).toFixed(3)}%`);
  expect(controlRatio).toBeGreaterThan(0.05);
});

test("tenant isolation in the UI: another user cannot open someone else's brand", async ({ browser }) => {
  const a = await browser.newContext();
  const pa = await a.newPage();
  await register(pa, uniqueEmail("owner"));
  await pa.getByLabel("Workspace name").fill("Private");
  await pa.getByRole("button", { name: "Create workspace" }).click();
  await pa.getByRole("form", { name: "Create brand" }).getByLabel("Brand name").fill("Secret Brand");
  await pa.getByRole("button", { name: "Create brand" }).click();
  await expect(pa.getByTestId("profile-version")).toHaveText("v1");
  const brandUrl = pa.url();

  const b = await browser.newContext();
  const pb = await b.newPage();
  await register(pb, uniqueEmail("intruder"));
  await pb.goto(brandUrl);
  await expect(pb.getByText("brand not found")).toBeVisible();
  await expect(pb.getByText("Secret Brand")).toHaveCount(0);
  await a.close();
  await b.close();
});

test("unauthenticated visitors are sent to sign in", async ({ page }) => {
  await page.goto("/studio");
  await expect(page).toHaveURL(/\/login$/);
});
