import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:4197/dist/",
    locale: "zh-CN",
    // Exercise visibility tracking and cross-frame hit testing in the full browser.
    channel: "chromium",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: "python3 -m http.server 4197 --bind 127.0.0.1",
    url: "http://127.0.0.1:4197/dist/",
  },
});
