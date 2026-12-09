import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: 2,
  retries: 0,
  globalTeardown: "./tests/e2e/teardown.js",
  timeout: 30000,
  expect: { timeout: 7000 },
  reporter: [["list"], ["json", { outputFile: "test-results/phase-g.json" }]],
  use: {
    baseURL: "http://127.0.0.1:5178",
    viewport: { width: 1280, height: 900 },
    permissions: ["camera"],
    launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] },
    trace: "off",
    screenshot: "only-on-failure",
  },
  webServer: [{
    env: { NODE_ENV: "development" },
    command: "npm run dev -- --host 127.0.0.1 --port 5178 --strictPort",
    url: "http://127.0.0.1:5178",
    reuseExistingServer: false,
  }, {
    command: "node ../backend/tests/support/browserServer.mjs",
    url: "http://127.0.0.1:5180/__qa/health",
    timeout: 180000,
    reuseExistingServer: false,
  }],
});
