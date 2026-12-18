import { defineConfig } from "@playwright/test";
import base from "./playwright.config.js";

// Same end-to-end suite on WebKit: `npx playwright test -c playwright.webkit.config.js --trace off`.
// The WebKit build used here has no camera API, so tests that need the (fake) camera cannot pass; the app shows
// "Camera unavailable" there, which a few tests do exercise.
export default defineConfig({
  ...base,
  reporter: [["list"], ["json", { outputFile: "test-results/webkit.json" }]],
  use: { ...base.use, browserName: "webkit", launchOptions: {} },
});
