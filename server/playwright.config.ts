import { defineConfig } from "@playwright/test";
if (!process.env.DATABASE_URL?.includes("127.0.0.1:55432/specaura_test_"))
  throw Error("Use npm run test:clinic with the isolated database.");
export default defineConfig({
  testDir: ".",
  testMatch: "clinic.spec.ts",
  timeout: 180000,
  use: {
    actionTimeout: 20000,
    baseURL: "http://127.0.0.1:5183",
    launchOptions: {
      args: [
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
        "--enable-unsafe-swiftshader",
      ],
    },
  },
  webServer: {
    command: "npm run start:clinic",
    cwd: process.cwd(),
    url: "http://127.0.0.1:5183/api/catalog",
    timeout: 60000,
  },
});
