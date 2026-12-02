import { defineConfig } from "@playwright/test";

// Reuses the production server started by `npm run start`. Point baseURL at a running
// instance for local gates; `webServer` boots one when nothing is listening.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:3111" },
  webServer: {
    command: "npm run start -- -p 3111",
    url: "http://localhost:3111/en",
    reuseExistingServer: true,
    timeout: 120000,
  },
});
