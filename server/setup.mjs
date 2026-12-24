import { randomBytes } from "node:crypto";
import { Secret } from "otpauth";
import { writeFileSync, existsSync } from "node:fs";
if (!existsSync(".env")) {
  const pass = () => randomBytes(20).toString("hex");
  const database = pass();
  const env = [
    "SYNTHETIC=true",
    "POSTGRES_PASSWORD=" + database,
    "DATABASE_URL=postgresql://postgres:" +
      database +
      "@127.0.0.1:55432/specaura",
  ];
  for (const id of [
    "customer",
    "guest2",
    "clinical",
    "cashier",
    "inventory",
    "quality",
    "release",
    "export",
    "admin",
    "service",
  ]) {
    env.push("PASS_" + id + "=" + pass());
    if (!["customer", "guest2"].includes(id))
      env.push("MFA_" + id + "=" + new Secret().base32);
  }
  writeFileSync(".env", env.join("\n") + "\n", { flag: "wx", mode: 0o600 });
}
