import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";

// Locally, tests read the same .env.local as the app (mail catcher URL, seed password). CI sets env directly.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const PORT = 3100;
// E2E_BASE_URL runs the suite against an already-running server, e.g. the Worker preview (npm run cf:preview).
const external = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: external ?? `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: external
    ? undefined
    : {
        command: `npm run build && npm run start -- -p ${PORT}`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
});
