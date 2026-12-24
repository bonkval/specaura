import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
export default defineConfig(({ mode }) => ({
  cacheDir:
    mode === "clinic" ? "node_modules/.vite-clinic" : "node_modules/.vite",
  plugins: [react()],
  ...(mode === "laravel" && {
    base: "/build/",
    publicDir: false,
    build: {
      outDir: "public/build",
      emptyOutDir: true,
      manifest: "manifest.json",
      rollupOptions: { input: "src/main.tsx" },
    },
  }),
  server: {
    host: "0.0.0.0",
    strictPort: true,
    ...(mode === "clinic"
      ? {
          proxy: { "/api": "http://127.0.0.1:3100" },
          headers: {
            "Permissions-Policy":
              'camera=(self "http://127.0.0.1:5174"), microphone=()',
          },
        }
      : {}),
    fs: {
      deny: [
        "**/recommender/**",
        "**/server/**",
        "**/laravel/**",
        "**/docs/*.pdf",
        "**/.env*",
        "**/*.log",
        ".env",
        ".env.*",
        "*.{crt,pem,key}",
        "**/.git/**",
        "**/.certs/**",
      ],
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
