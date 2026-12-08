import { defineConfig, devices } from "@playwright/test"

export default defineConfig({
  testDir: "./tests",
  use: { baseURL: "http://localhost:5173", channel: "chrome" },
  projects: [{ name: "mobile", use: { ...devices["iPhone 15"], channel: "chrome", defaultBrowserType: "chromium" } }],
  webServer: {
    command: "pnpm exec vite app",
    cwd: "..",
    url: "http://localhost:5173",
    reuseExistingServer: true,
  },
})
