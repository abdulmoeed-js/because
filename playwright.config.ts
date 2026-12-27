import { defineConfig } from "@playwright/test";

/**
 * Smoke tests. By default they build nothing and start the app from the last `npm run build`.
 * To check a deployed copy instead: SMOKE_URL=https://… npm run test:smoke
 */
const remote = process.env.SMOKE_URL;

// The app only lets you log hours that have passed, so run every test at about 1 PM local time,
// whatever the time is on the machine. "Etc/GMT-5" is five hours ahead of UTC.
const ahead = 13 - new Date().getUTCHours();
const timezoneId = ahead === 0 ? "UTC" : `Etc/GMT${ahead > 0 ? "-" : "+"}${Math.abs(ahead)}`;

export default defineConfig({
  testDir: "./e2e",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [["list"], ["json", { outputFile: "test-results/smoke.json" }]],
  use: {
    baseURL: remote ?? "http://localhost:3000",
    timezoneId,
    locale: "en-US",
    permissions: ["clipboard-read", "clipboard-write"],
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "phone", use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    { name: "tablet", use: { viewport: { width: 820, height: 1180 }, hasTouch: true } },
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: remote ? undefined : { command: "npm run start", url: "http://localhost:3000", reuseExistingServer: true },
});
