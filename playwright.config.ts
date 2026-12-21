import { defineConfig, devices } from "@playwright/test";

const testApiPort = 28000 + (process.pid % 10000);

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  use: {
    baseURL: "http://127.0.0.1:5173",
    viewport: { width: 1440, height: 900 },
    channel: "chrome",
  },
  webServer: [
    {
      command: `uv run --directory backend uvicorn app.main:app --host 127.0.0.1 --port ${testApiPort}`,
      url: `http://127.0.0.1:${testApiPort}/api/auth/config`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        ACCOUNTABLE_TEST_AUTH: "1",
        ACCOUNTABLE_TEST_DATABASE_URL: "sqlite:///test-e2e.db",
      },
    },
    {
      command: "npm run dev:frontend",
      url: "http://127.0.0.1:5173",
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        ACCOUNTABLE_API_URL: `http://127.0.0.1:${testApiPort}`,
        VITE_TEST_AUTH: "true",
      },
    },
  ],
});
