import { defineConfig, devices } from "@playwright/test";

const PORT_WEB = 5173;
const PORT_BACKEND = 4000;
const BASE_URL = `http://localhost:${PORT_WEB}`;

export default defineConfig({
  testDir: "./e2e",
  testMatch: /.*\.spec\.ts/,
  globalTeardown: "./e2e/global-teardown.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    video: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "pnpm --filter @app/backend dev",
      cwd: "../..",
      url: `http://localhost:${PORT_BACKEND}/graphql`,
      reuseExistingServer: true,
      stdout: "ignore",
      stderr: "pipe",
      timeout: 60_000,
    },
    {
      command: "pnpm --filter @app/web dev",
      cwd: "../..",
      url: BASE_URL,
      reuseExistingServer: true,
      stdout: "ignore",
      stderr: "pipe",
      timeout: 60_000,
    },
  ],
});
