import { defineConfig, devices } from "@playwright/test";

const API_PORT = Number(process.env.AETHER_E2E_API_PORT ?? 8100);
const WEB_PORT = Number(process.env.AETHER_E2E_WEB_PORT ?? 3100);
const apiUrl = `http://127.0.0.1:${API_PORT}`;

// Real services end to end: Postgres (aether_e2e), FastAPI, the worker, the Node export renderer
// and a production build of the web app. Nothing is mocked.
export default defineConfig({
  testDir: "./specs",
  timeout: 90_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
    trace: "off",
    ...devices["Desktop Chrome"],
    deviceScaleFactor: 1,
  },
  webServer: [
    {
      command: "../../scripts/e2e_backend.sh",
      url: `${apiUrl}/health`,
      env: { AETHER_E2E_API_PORT: String(API_PORT) },
      reuseExistingServer: false,
      timeout: 120_000,
      stdout: "pipe",
    },
    {
      // Rewrites are fixed at build time, so the e2e build targets the e2e API port.
      command: `pnpm --filter web build && pnpm --filter web exec next start -H 127.0.0.1 -p ${WEB_PORT}`,
      url: `http://127.0.0.1:${WEB_PORT}/login`,
      env: { AETHER_API_URL: apiUrl },
      reuseExistingServer: false,
      timeout: 240_000,
    },
  ],
});
