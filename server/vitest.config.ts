import { defineConfig } from "vitest/config";
export default defineConfig({
  esbuild: {
    tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
  },
  test: { include: ["server/*.test.ts"], testTimeout: 15000 },
});
