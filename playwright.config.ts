import { defineConfig, devices } from "@playwright/test";

// E2E config. testDir is scoped to tests/e2e so Playwright's default
// testMatch (which also matches *.test.ts) does NOT pick up the vitest
// unit/service suites under tests/. Playwright drives the real Next.js dev
// server (started below) against the same dev Postgres the unit tests use.
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60000,
  expect: { timeout: 15000 },
  globalSetup: "./tests/e2e/global-setup.ts",
  use: {
    baseURL: "http://localhost:3100",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // -p 3100 so E2E never collides with a hand-started `npm run dev` on 3000.
    command: "npm run dev -- -p 3100",
    url: "http://localhost:3100/api/health",
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
});
