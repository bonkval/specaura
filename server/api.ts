import "reflect-metadata";
import { needsAction } from "../src/orderStatus";
import {
  Controller,
  Module,
  Get,
  Post,
  Req,
  Res,
  ForbiddenException,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { z } from "zod";
import { register, clinicTasks } from "./accounts";
import {
  db,
  atomic,
  audit,
  login,
  hash,
  requireCheck,
  createSession,
} from "./core";
import { processSale } from "./sales";
import { webhook } from "./payment";
import { preferences } from "./preferences";
const attempts = new Map<string, { time: number; count: number }>();
@Controller("api")
class Clinic {
  @Get("catalog")
  async catalog() {
    return (
      await db.frame.findMany({
        where: { active: true },
        orderBy: { id: "asc" },
      })
    ).map((f) => ({
      ...(f.product as object),
      progressive: f.progressive,
      stock: f.stock,
    }));
  }
  @Post("webhook")
  async payment(@Req() req: any) {
    try {
      return await webhook(
        req.rawBody,
        req.headers["paymongo-signature"] || "",
      );
    } catch {
      throw new ForbiddenException();
    }
  }
  @Post("command")
  async command(@Req() req: any, @Res({ passthrough: true }) res: any) {
    res.setHeader("Cache-Control", "no-store");
    requireCheck(
      req.headers.origin ===
        (process.env.APP_ORIGIN || "http://127.0.0.1:5183") &&
        req.is("application/json"),
    );
    const b = req.body;
    const session = hash(
      req.headers.cookie?.match(
        /(?:^|; )spec_session=([a-f0-9]{64})(?:;|$)/,
      )?.[1] || "",
    );
    let actor = "anonymous";
    let action = "unknown";
    try {
      const result = await atomic(async (tx) => {
        if (b.action === "login" || b.action === "register") {
          action = b.action;
          const limiter = attempts.get(req.ip);
          if (!limiter || limiter.time < Date.now())
            attempts.set(req.ip, { time: Date.now() + 60000, count: 1 });
          else requireCheck(++limiter.count <= 20);
          let token: string;
          if (action === "register") {
            actor = await register(tx, b);
            token = await createSession(tx, actor);
          } else {
            const { id, password, otp } = z
              .object({
                id: z.string().regex(/^\w{1,48}$/),
                password: z.string().max(128),
                otp: z.string().max(6),
              })
              .parse(b);
            token = await login(tx, id, password, otp);
            actor = id;
          }
          await tx.session.deleteMany({ where: { id: session } });
          await audit(
            tx,
            actor,
            action,
            action === "register" ? actor : "session",
            "allowed",
            1,
          );
          return { token };
        }
        if (b.action === "me" && !req.headers.cookie?.includes("spec_session="))
          return { anonymous: true };
        const current = await tx.session.findUnique({
          where: { id: session, expires: { gt: new Date() } },
        });
        if (!current) return { expired: true };
        const user = await tx.staff.findUniqueOrThrow({
          where: { id: current.actor },
        });
        actor = user.id;
        action = z
          .string()
          .regex(/^[a-z]{1,20}$/)
          .parse(b.action);
        if (action === "logout") {
          await tx.consent.updateMany({
            where: { session },
            data: { challenge: null, withdrawn: true },
          });
          await tx.session.delete({ where: { id: session } });
          return { logout: true };
        }
        if (action === "me") {
          const patients = await tx.patient.findMany({
            where:
              user.role === "customer"
                ? { owner: actor }
                : { tasks: { has: actor } },
            select: { id: true },
            orderBy: { id: "asc" },
          });
          const identity = {
            id: actor,
            role: user.role,
            expires: current.expires,
          };
          if (user.role === "customer" || !patients.length)
            return { ...identity, patients };
          const archived = await tx.revision.findMany({
            where: { kind: "archive" },
            select: { subject: true },
          });
          const rows = await tx.sale.findMany({
            where: {
              patient: { in: patients.map((p) => p.id) },
              id: { notIn: archived.map((a) => a.subject) },
            },
            select: {
              patient: true,
              accepted: true,
              clinical: true,
              paymentReview: true,
              allocated: true,
              work: true,
              quality: true,
              total: true,
              paid: true,
              released: true,
            },
          });
          const queue = patients.map((p) => {
            const orders = rows.filter((s) => s.patient === p.id);
            return {
              ...p,
              count: orders.length,
              pending: orders.filter((s) => needsAction(s, user.role)).length,
            };
          });
          return {
            ...identity,
            patients: queue.sort(
              (a, b) => b.pending - a.pending || b.count - a.count,
            ),
          };
        }
        if (action === "reset") {
          requireCheck(
            process.env.SYNTHETIC === "true" &&
              user.role === "admin" &&
              b.confirm === "reset synthetic workspace",
          );
          const samples = ["customer", "guest2"];
          const open = await tx.sale.findMany({
            where: { patient: { in: samples } },
          });
          for (const sale of open) {
            const archived = await tx.revision.findFirst({
              where: { subject: sale.id, kind: "archive" },
            });
            if (archived) continue;
            if (sale.allocated && !sale.released)
              await tx.frame.update({
                where: { id: sale.frame },
                data: { stock: { increment: 1 }, version: { increment: 1 } },
              });
            await tx.revision.create({
              data: {
                subject: sale.id,
                kind: "archive",
                version: sale.version,
                data: { synthetic: true },
              },
            });
            await tx.sale.update({
              where: { id: sale.id },
              data: { token: null, expiry: null, version: { increment: 1 } },
            });
            await tx.intent.updateMany({
              where: { sale: sale.id },
              data: { used: true },
            });
          }
          await tx.session.deleteMany({ where: { actor: { in: samples } } });
          await tx.passport.deleteMany({ where: { owner: { in: samples } } });
          await audit(tx, actor, "reset", "synthetic", "allowed", 1);
          return { ok: true };
        }
        if (action === "settings") {
          requireCheck(user.role === "admin");
          const patients = await tx.patient.findMany({
            select: { id: true, tasks: true, version: true },
            orderBy: { id: "asc" },
          });
          const staff = await tx.staff.findMany({
            where: { role: { in: clinicTasks } },
            select: { id: true },
          });
          const policy = await tx.policy.findUniqueOrThrow({
            where: { id: 1 },
          });
          await audit(tx, actor, action, "access", "allowed", policy.version);
          return { patients, staff, policy };
        }
        if (action === "assign") {
          requireCheck(user.role === "admin");
          const { patient, staff } = z
            .object({ patient: z.string(), staff: z.array(z.string()).max(50) })
            .parse(b);
          requireCheck(
            (await tx.staff.count({
              where: {
                id: { in: staff },
                role: {
                  in: [
                    "clinical",
                    "inventory",
                    "service",
                    "quality",
                    "cashier",
                    "release",
                  ],
                },
              },
            })) === staff.length,
          );
          const record = await tx.patient.update({
            where: {
              id: patient,
              version: z.int().positive().parse(b.version),
            },
            data: { tasks: staff, version: { increment: 1 } },
          });
          await audit(tx, actor, action, patient, "allowed", record.version);
          return { ok: true };
        }
        if (action === "export") {
          requireCheck(user.role === "export");
          const rows = await tx.sale.groupBy({
            by: ["frame"],
            _count: true,
            _sum: { paid: true },
          });
          await audit(tx, actor, action, "totals", "allowed", 1);
          return { rows };
        }
        if (action === "reviews") {
          requireCheck(user.role === "admin");
          return {
            reviews: await tx.review.findMany({
              orderBy: { id: "desc" },
              take: 100,
            }),
          };
        }
        if (action === "matrix") {
          requireCheck(user.role === "admin");
          const fields = z.array(z.enum(["clinical", "quality", "work"]));
          const matrix = z
            .object({ rx: fields, material: fields, name: z.tuple([]) })
            .strict()
            .parse(b.matrix);
          requireCheck(
            ["clinical", "quality", "work"].every((k) =>
              matrix.rx.includes(k as any),
            ) && matrix.material.includes("quality"),
          );
          const policy = await tx.policy.update({
            where: { id: 1, version: z.int().positive().parse(b.version) },
            data: { matrix, version: { increment: 1 } },
          });
          await audit(tx, actor, action, "matrix", "allowed", policy.version);
          return policy;
        }
        if (action === "receive") {
          requireCheck(user.role === "inventory");
          const data = z
            .object({
              id: z.uuid(),
              supplier: z.string().trim().min(1).max(80),
              frame: z.int(),
              quantity: z.int().positive(),
            })
            .parse(b);
          await tx.receipt.create({ data });
          const frame = await tx.frame.update({
            where: { id: data.frame },
            data: {
              stock: { increment: data.quantity },
              version: { increment: 1 },
            },
          });
          await audit(
            tx,
            actor,
            action,
            String(frame.id),
            "allowed",
            frame.version,
          );
          return { stock: frame.stock };
        }
        if (
          [
            "consent",
            "withdraw",
            "label",
            "save",
            "delete",
            "passport",
            "rank",
            "rate",
          ].includes(action)
        ) {
          requireCheck(user.role === "customer");
          return preferences(tx, user.id, session, b);
        }
        const data = await processSale(tx, user, b);
        if (action === "read")
          await audit(tx, actor, action, b.patient, "allowed", 0);
        return data;
      }, b?.action !== "release");
      if ("expired" in result) {
        res.clearCookie("spec_session", { path: "/api" });
        res.status(401);
        return { expired: true };
      }
      if ("token" in result) {
        res.cookie("spec_session", result.token, {
          httpOnly: true,
          sameSite: "strict",
          secure: process.env.SYNTHETIC !== "true",
          maxAge: 1800000,
          path: "/api",
        });
        return { ok: true };
      }
      if ("logout" in result) res.clearCookie("spec_session", { path: "/api" });
      return result;
    } catch {
      if (b?.action !== "me")
        await atomic((tx) =>
          audit(tx, actor, action, "request", "denied", 0),
        ).catch(() => {});
      throw new ForbiddenException();
    }
  }
}
@Module({ controllers: [Clinic] })
class App {}
export async function createApp() {
  const app = await NestFactory.create(App, { rawBody: true, logger: false });
  await app.init();
  return app;
}
