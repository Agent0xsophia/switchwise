import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  use: { baseURL: "http://127.0.0.1:5173", trace: "on-first-retry" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    { command: "npm run dev:web", url: "http://127.0.0.1:5173", reuseExistingServer: true, timeout: 60_000 },
    // The what-if and Monid tests use the real engine routes; only the model output is mocked.
    { command: "npm run dev:api", url: "http://127.0.0.1:8787/api/health", reuseExistingServer: true, timeout: 60_000 },
  ],
});
