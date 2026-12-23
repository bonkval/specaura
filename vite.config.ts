import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    strictPort: true,
    fs: {
      deny: [".env", ".env.*", "*.{crt,pem,key}", "**/.git/**", "**/.certs/**"],
    },
    ...(mode === "lan-https"
      ? {
          https: {
            key: readFileSync(".certs/server.key"),
            cert: readFileSync(".certs/server.crt"),
          },
        }
      : {}),
  },
}));
