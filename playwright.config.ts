import { defineConfig } from "@playwright/test";
import { loadEnvFile } from "node:process";
loadEnvFile();
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  timeout: 120000,
  workers: 1,
  use: { baseURL: "http://localhost:3000" },
  reporter: "list",
});
