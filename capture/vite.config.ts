import { defineConfig } from "vite";

export default defineConfig({
  cacheDir: "../node_modules/.vite-capture",
  root: "capture",
  publicDir: "../public",
  esbuild: { jsx: "automatic" },
  server: {
    host: "127.0.0.1",
    port: 5174,
    strictPort: true,
    fs: {
      allow: ["../src", ".", "../node_modules", "../public"],
      deny: ["**/.env*", "**/.git/**", "**/.certs/**"],
    },
    headers: {
      "Content-Security-Policy":
        "default-src 'none'; frame-ancestors http://127.0.0.1:5183; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; connect-src 'self' ws://127.0.0.1:5174; img-src 'self' data: blob:; font-src 'self'; worker-src 'self' blob:; base-uri 'none'; form-action 'none'",
      "Permissions-Policy": "camera=(self), microphone=(), geolocation=()",
      "Referrer-Policy": "no-referrer",
    },
  },
});
