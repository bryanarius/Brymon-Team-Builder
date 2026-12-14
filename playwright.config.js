const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests/E2E",

  use: {
    // BASE_URL runs the suite against another server, e.g. one using a
    // freshly built database.
    baseURL: process.env.BASE_URL ?? "http://localhost:8000",
    browserName: "chromium",
    headless: true,
  },
});
