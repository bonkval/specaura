import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { db, hash, requireCheck } from "./core";

const folder = "server/backups/";
const mode = process.argv[2];
const key = process.argv[3] || String(Date.now());
requireCheck(/^\d{10,15}$/.test(key));
requireCheck(new URL(process.env.DATABASE_URL!).pathname === "/specaura");
const path = folder + key;
const digest = (data: Buffer) =>
  createHash("sha256").update(data).digest("hex");
const files = [
  "server/schema.prisma",
  "server/policy/clinic.rego",
  "server/policy/auth.rego",
  ...["public/models", "public/wasm", "public/images"].flatMap((dir) =>
    readdirSync(dir)
      .sort()
      .map((file) => dir + "/" + file),
  ),
];
const versions = files.map((file) => [file, digest(readFileSync(file))]);
function run(args: string[], input?: Buffer) {
  return execFileSync(
    "docker",
    ["compose", "exec", "-T", "postgres", ...args],
    { input, maxBuffer: 256 * 1024 * 1024 },
  );
}
async function evidence(client: PrismaClient) {
  let previous = "genesis";
  for (const item of await client.audit.findMany({ orderBy: { id: "asc" } })) {
    requireCheck(
      item.previous === previous && item.digest === hash(previous + item.body),
    );
    previous = item.digest;
  }
  const payments = await client.payment.findMany({ orderBy: { id: "asc" } });
  const sales = await client.sale.findMany({ orderBy: { id: "asc" } });
  for (const sale of sales)
    requireCheck(
      payments
        .filter((p) => p.sale === sale.id)
        .reduce((sum, p) => sum + p.amount, 0) === sale.paid,
    );
  return hash(
    JSON.stringify({
      previous,
      payments,
      sales,
      events: await client.event.findMany({ orderBy: { id: "asc" } }),
      policy: await client.policy.findMany(),
    }),
  );
}
if (mode === "backup") {
  mkdirSync(folder, { recursive: true });
  const before = await evidence(db);
  const dump = run([
    "pg_dump",
    "-U",
    "postgres",
    "-Fc",
    '--exclude-table-data=public."Session"',
    '--exclude-table-data=public."Consent"',
    "specaura",
  ]);
  requireCheck(before === (await evidence(db)));
  writeFileSync(path + ".dump", dump, { flag: "wx" });
  writeFileSync(
    path + ".json",
    JSON.stringify({ versions, digest: digest(dump), before }),
    { flag: "wx" },
  );
  console.log("Backup", key);
} else if (mode === "restore") {
  const manifest = JSON.parse(readFileSync(path + ".json", "utf8"));
  const dump = readFileSync(path + ".dump");
  requireCheck(
    digest(dump) === manifest.digest &&
      JSON.stringify(versions) === JSON.stringify(manifest.versions),
  );
  requireCheck((await evidence(db)) === manifest.before);
  const target = "verified_" + Date.now();
  run(["createdb", "-U", "postgres", target]);
  run(["pg_restore", "--exit-on-error", "-U", "postgres", "-d", target], dump);
  const url = new URL(process.env.DATABASE_URL!);
  url.pathname = "/" + target;
  const restored = new PrismaClient({ datasourceUrl: url.href });
  requireCheck(
    (await evidence(restored)) === manifest.before &&
      (await evidence(db)) === manifest.before,
  );
  requireCheck((await restored.session.count()) === 0);
  console.log("Reconciled isolated restore", target);
  await restored.$disconnect();
} else throw Error("Use backup or restore <timestamp>");
await db.$disconnect();
