import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { Secret } from "otpauth";
const suite = process.argv[2];
const url = new URL(process.env.DATABASE_URL);
if (
  !["clinic", "api"].includes(suite) ||
  url.host !== "127.0.0.1:55432" ||
  process.env.SYNTHETIC !== "true"
)
  throw Error("Tests require the local synthetic Docker setup");
const name = "specaura_test_" + randomBytes(12).toString("hex");
url.pathname = "/" + name;
const env = {
  ...process.env,
  DATABASE_URL: url.href,
  CONTROL_MODE: "dependency-aware OPA",
  PAYMONGO_WEBHOOK_SECRET: "",
};
for (const key of Object.keys(env)) {
  if (key.startsWith("PASS_")) env[key] = randomBytes(20).toString("hex");
  if (key.startsWith("MFA_")) env[key] = new Secret().base32;
}
function postgres(tool) {
  execFileSync(
    "docker",
    ["compose", "exec", "-T", "postgres", tool, "-U", "postgres", name],
    { stdio: "inherit" },
  );
}
function run(...args) {
  execFileSync(process.execPath, args, { stdio: "inherit", env });
}
postgres("createdb");
try {
  run(
    "node_modules/prisma/build/index.js",
    "migrate",
    "deploy",
    "--schema",
    "server/schema.prisma",
  );
  run("--import", "tsx", "server/seed.ts");
  const args = process.argv.slice(3);
  if (suite === "api")
    run(
      "node_modules/vitest/vitest.mjs",
      "run",
      "--config",
      "server/vitest.config.ts",
      ...args,
    );
  else
    run(
      "node_modules/@playwright/test/cli.js",
      "test",
      "--config",
      "server/playwright.config.ts",
      ...args,
    );
} finally {
  postgres("dropdb");
}
