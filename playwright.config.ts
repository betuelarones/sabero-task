import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  use: {
    baseURL: process.env.SABERO_TEST_BASE_URL,
    trace: "off",
    screenshot: "off",
    video: "off",
  },
});
