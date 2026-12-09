import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

// Ключ тестового кошелька и адрес RPC лежат вне кода
if (existsSync(".env.test.local")) process.loadEnvFile(".env.test.local");

const PORT = 8102;

export default defineConfig({
  testDir: "./e2e",
  // транзакции в Sepolia подтверждаются 10–40 секунд
  timeout: 180_000,
  expect: { timeout: 120_000 },
  // один кошелёк — один nonce, поэтому тесты идут строго по очереди
  workers: 1,
  fullyParallel: false,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    viewport: { width: 1000, height: 900 },
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npx next start -H 127.0.0.1 -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: true,
  },
});
