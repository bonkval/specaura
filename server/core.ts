import { PrismaClient, Prisma } from "@prisma/client";
import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { TOTP } from "otpauth";
import { ForbiddenException } from "@nestjs/common";
export const db = new PrismaClient();
export type Tx = Prisma.TransactionClient;
export const random = () => randomBytes(32).toString("hex");
export const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export function requireCheck(value: unknown): asserts value {
  if (!value) throw new ForbiddenException();
}
export function password(value: string, salt = random()) {
  return salt + "." + scryptSync(value, salt, 64).toString("hex");
}
export async function login(tx: Tx, id: string, secret: string, code: string) {
  const user = await tx.staff.findUnique({ where: { id } });
  const digest = password(secret, user?.password.split(".")[0]);
  requireCheck(
    user && timingSafeEqual(Buffer.from(user.password), Buffer.from(digest)),
  );
  if (user.role !== "customer") {
    const key = process.env["MFA_" + id];
    requireCheck(key);
    const otp = new TOTP({ secret: key });
    const now = Date.now();
    requireCheck(
      otp.validate({ token: code, timestamp: now, window: 0 }) === 0,
    );
    const counter = BigInt(Math.floor(now / 30000));
    requireCheck(
      (
        await tx.staff.updateMany({
          where: { id, lastOtp: { lt: counter } },
          data: { lastOtp: counter },
        })
      ).count === 1,
    );
  }
  return createSession(tx, id);
}
export async function createSession(tx: Tx, id: string) {
  const token = random();
  await tx.session.create({
    data: {
      id: hash(token),
      actor: id,
      expires: new Date(Date.now() + 1800000),
    },
  });
  return token;
}
export async function audit(
  tx: Tx,
  actor: string,
  action: string,
  object: string,
  outcome: string,
  version: number,
) {
  await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(57118)`;
  const previous =
    (await tx.audit.findFirst({ orderBy: { id: "desc" } }))?.digest ??
    "genesis";
  const policy = await tx.policy.findUniqueOrThrow({ where: { id: 1 } });
  const body = JSON.stringify({
    actor,
    action,
    object,
    outcome,
    version,
    policy: policy.version,
    time: new Date(),
    mode: process.env.CONTROL_MODE || "dependency-aware",
  });
  await tx.audit.create({
    data: { previous, body, digest: hash(previous + body) },
  });
  if (
    outcome === "denied" &&
    (await tx.audit.count({
      where: {
        body: {
          contains: JSON.stringify({ actor, action, object, outcome }).slice(
            0,
            -1,
          ),
        },
      },
    })) %
      3 ===
      0
  )
    await tx.review.create({
      data: { event: action, reason: "Repeated denial: " + actor },
    });
}
export async function atomic<T>(
  run: (tx: Tx) => Promise<T>,
  retry = true,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await db.$transaction(run, {
        isolationLevel: "Serializable",
        timeout: 8000,
      });
    } catch (error) {
      if (
        !retry ||
        attempt >= 2 ||
        !(error instanceof Prisma.PrismaClientKnownRequestError)
      )
        throw error;
      const auditConflict =
        error.code === "P2002" && error.meta?.modelName === "Audit";
      if (error.code !== "P2034" && !auditConflict) throw error;
    }
  }
}
