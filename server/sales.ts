import type { Sale, Staff } from "@prisma/client";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { Tx, requireCheck, hash, random, audit } from "./core";
import { credit } from "./payment";
const roles = {
  quote: "customer",
  accept: "customer",
  issue: "customer",
  correct: "clinical",
  approve: "clinical",
  material: "clinical",
  prepare: "inventory",
  quality: "quality",
  reconcile: "cashier",
  cash: "cashier",
  intent: "cashier",
  release: "release",
  service: "service",
  certificate: "clinical",
  rename: "customer",
  read: "any",
};
export const input = z
  .object({
    action: z.enum(Object.keys(roles) as [keyof typeof roles]),
    patient: z.string().max(64),
    id: z.uuid().optional(),
    version: z.int().positive().optional(),
    frame: z.int().positive().optional(),
    rx: z.boolean().optional(),
    lens: z.int().min(0).max(2).optional(),
    amount: z.int().positive().optional(),
    key: z.uuid().optional(),
    code: z.string().length(64).optional(),
    text: z.string().trim().min(1).max(200).optional(),
    checks: z
      .tuple([z.literal(true), z.literal(true), z.literal(true)])
      .optional(),
    sphere: z
      .tuple([z.number().min(-30).max(30), z.number().min(-30).max(30)])
      .optional(),
  })
  .strict();
export async function revision(
  tx: Tx,
  subject: string,
  kind: string,
  version: number,
  data: any,
) {
  await tx.revision.create({ data: { subject, kind, version, data } });
}
export function present(sale: Sale) {
  const { token, expiry, ...visible } = sale;
  return visible;
}
import { options } from "../src/quotes";
export async function processSale(tx: Tx, user: Staff, body: unknown) {
  const b = input.parse(body);
  const action = b.action;
  requireCheck(roles[action] === "any" || roles[action] === user.role);
  const patient = await tx.patient.findUniqueOrThrow({
    where: { id: b.patient },
  });
  requireCheck(
    user.role === "customer"
      ? patient.owner === user.id
      : patient.tasks.includes(user.id),
  );
  const archive = await tx.revision.findMany({
    where: { kind: "archive" },
    select: { subject: true },
  });
  const sales = await tx.sale.findMany({
    where: {
      patient: patient.id,
      id: { notIn: archive.map((r) => r.subject) },
    },
    orderBy: { id: "asc" },
  });
  if (action === "read") {
    const history = await tx.revision.findMany({
      where: {
        subject: { in: sales.map((s) => s.id) },
        ...(user.role === "clinical" || user.role === "customer"
          ? {}
          : { kind: { notIn: ["prescription", "certificate"] } }),
      },
      orderBy: { id: "asc" },
    });
    return { sales: sales.map(present), history, patient: patient.name };
  }
  const policy = await tx.policy.findUniqueOrThrow({ where: { id: 1 } });
  const matrix = z
    .record(z.string(), z.array(z.enum(["clinical", "work", "quality"])))
    .parse(policy.matrix);
  if (action === "quote") {
    requireCheck(b.frame && b.rx !== undefined);
    const frame = await tx.frame.findUniqueOrThrow({
      where: { id: b.frame, active: true },
    });
    requireCheck(frame.stock > 0);
    const quotes = options(
      (frame.product as any).price,
      b.rx,
      frame.progressive,
    );
    const lens = b.lens ?? 0;
    requireCheck(quotes[lens]);
    const sale = await tx.sale.create({
      data: {
        id: randomUUID(),
        patient: patient.id,
        frame: b.frame,
        total: quotes[lens].total,
        clinical: !b.rx,
        rx: b.rx ? 1 : 0,
      },
    });
    await revision(tx, sale.id, "quotation", 1, {
      quotes,
      lens,
      preliminary: b.rx,
    });
    await revision(tx, sale.id, "order", 1, present(sale));
    await audit(tx, user.id, action, sale.id, "allowed", 1);
    return { sale: present(sale) };
  }
  const s = sales.find((row) => row.id === b.id);
  requireCheck(s && b.version === s.version);
  const version = s.version + 1;
  const where = { id: s.id, version: s.version };
  const frame = await tx.frame.findUniqueOrThrow({ where: { id: s.frame } });
  const quote = await tx.revision.findFirstOrThrow({
    where: { subject: s.id, kind: "quotation" },
    orderBy: { version: "desc" },
  });
  const compatible =
    frame.active && ((quote.data as any).lens !== 2 || frame.progressive);
  let code: string | undefined;
  if (action === "rename") {
    requireCheck(b.text);
    await tx.patient.update({
      where: { id: patient.id },
      data: { name: b.text, version: { increment: 1 } },
    });
    await revision(tx, patient.id, "patient", patient.version + 1, {
      name: b.text,
    });
  } else if (action === "certificate" || action === "service") {
    requireCheck(
      b.text && (action === "service" ? s.released : s.clinical && s.rx > 0),
    );
    await revision(tx, s.id, action, version, { text: b.text, actor: user.id });
  } else {
    requireCheck(!s.released);
    switch (action) {
      case "correct":
      case "material": {
        const field = action === "correct" ? "rx" : "material";
        if (field === "rx") {
          requireCheck(s.rx && b.sphere && s.clinical);
          s.rx++;
          await revision(tx, s.id, "prescription", s.rx, { sphere: b.sphere });
        } else {
          requireCheck(b.text && s.clinical && !!s.rx);
          s.material++;
          await revision(tx, s.id, "material", s.material, {
            material: b.text,
          });
        }
        for (const key of matrix[field]) s[key] = false;
        if (field === "material") {
          // The new specification needs fresh acceptance. Existing funds stay in
          // the ledger. They cannot fund additional work until reviewed.
          s.accepted = false;
          s.paymentReview = s.paid > 0;
          await tx.intent.updateMany({
            where: { sale: s.id, used: false, expires: { gt: new Date() } },
            data: { expires: new Date() },
          });
          await revision(tx, s.id, "quotation", version, {
            ...(quote.data as object),
            material: s.material,
            rx: s.rx,
            preliminary: !s.clinical,
          });
        }
        s.token = null;
        s.expiry = null;
        break;
      }
      case "approve":
        requireCheck(s.rx && !s.clinical);
        if (
          s.rx === 1 &&
          !(await tx.revision.count({
            where: { subject: s.id, kind: "prescription" },
          }))
        ) {
          requireCheck(b.sphere);
          await revision(tx, s.id, "prescription", 1, { sphere: b.sphere });
        }
        s.clinical = true;
        await revision(tx, s.id, "quotation", version, {
          ...(quote.data as object),
          preliminary: false,
          rx: s.rx,
        });
        break;
      case "accept":
        requireCheck(
          compatible &&
            (s.allocated || frame.stock > 0) &&
            s.clinical &&
            !s.accepted,
        );
        s.accepted = true;
        await revision(tx, s.id, "acceptance", version, {
          quotation: quote.version,
          material: s.material,
          total: s.total,
        });
        break;
      case "reconcile": {
        requireCheck(
          s.clinical &&
            s.paymentReview &&
            s.accepted &&
            s.paid > 0 &&
            b.amount === s.paid,
        );
        const ledger = await tx.payment.aggregate({
          where: { sale: s.id },
          _sum: { amount: true },
        });
        requireCheck(ledger._sum.amount === s.paid && s.paid <= s.total);
        await revision(tx, s.id, "reconciliation", version, {
          amount: s.paid,
          quotation: quote.version,
          material: s.material,
          actor: user.id,
        });
        s.paymentReview = false;
        break;
      }
      case "cash":
        requireCheck(b.amount && b.key && compatible);
        await credit(tx, s, "cash:" + b.key, b.amount, "cash");
        break;
      case "intent":
        requireCheck(
          s.accepted &&
            !s.paymentReview &&
            s.clinical &&
            b.amount &&
            b.amount <= s.total - s.paid &&
            b.text &&
            /^pi_[A-Za-z0-9]+$/.test(b.text),
        );
        await tx.intent.create({
          data: {
            id: b.text,
            sale: s.id,
            amount: b.amount,
            expires: new Date(Date.now() + 900000),
          },
        });
        break;
      case "prepare":
        requireCheck(
          s.accepted &&
            !s.paymentReview &&
            s.allocated &&
            s.clinical &&
            !s.work,
        );
        s.work = true;
        await revision(tx, s.id, "work", version, {
          rx: s.rx,
          material: s.material,
        });
        break;
      case "quality":
        requireCheck(
          s.accepted &&
            !s.paymentReview &&
            s.work &&
            s.clinical &&
            !s.quality &&
            b.checks,
        );
        s.quality = true;
        await revision(tx, s.id, "quality", version, {
          checks: b.checks,
          rx: s.rx,
          material: s.material,
        });
        break;
      case "issue":
        requireCheck(
          s.accepted &&
            !s.paymentReview &&
            s.quality &&
            s.clinical &&
            s.work &&
            s.paid === s.total,
        );
        code = random();
        s.token = hash(code);
        s.expiry = new Date(Date.now() + 300000);
        break;
      case "release": {
        requireCheck(
          s.token &&
            b.code &&
            s.token === hash(b.code) &&
            s.expiry &&
            s.expiry > new Date(),
        );
        const latest = async (kind: string) =>
          tx.revision.findFirst({
            where: { subject: s.id, kind },
            orderBy: { version: "desc" },
          });
        const quality = (await latest("quality"))?.data as
          { rx: number; material: number } | undefined;
        const work = (await latest("work"))?.data as
          { rx: number; material: number } | undefined;
        const snapshot = {
          ...present(s),
          qualityRx: quality?.rx,
          qualityMaterial: quality?.material,
          workRx: work?.rx,
          workMaterial: work?.material,
          materialRequiresWork: matrix.material.includes("work"),
          frameVersion: frame.version,
          patientVersion: patient.version,
          policy: policy.version,
          engine: 1,
        };
        requireCheck(
          s.allocated &&
            s.clinical &&
            s.accepted &&
            !s.paymentReview &&
            s.work &&
            s.quality &&
            s.paid === s.total,
        );
        if (process.env.CONTROL_MODE !== "standard-control baseline") {
          const response = await fetch(
            "http://127.0.0.1:8181/v1/data/clinic/decision",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ input: snapshot }),
              signal: AbortSignal.timeout(1500),
            },
          );
          requireCheck(response.ok);
          const result = (await response.json()).result;
          requireCheck(
            result?.allow === true &&
              result.engine === 1 &&
              result.policy === policy.version &&
              result.version === s.version,
          );
        }
        for (const lock of [
          tx.policy.update({
            where: { id: 1, version: policy.version },
            data: { version: policy.version },
          }),
          tx.patient.update({
            where: { id: patient.id, version: patient.version },
            data: { version: patient.version },
          }),
          tx.frame.update({
            where: { id: frame.id, version: frame.version },
            data: { version: frame.version },
          }),
        ])
          await lock;
        requireCheck(s.expiry > new Date());
        await revision(tx, s.id, "release", version, snapshot);
        s.released = true;
        s.token = null;
        s.expiry = null;
        break;
      }
    }
  }
  s.version = version;
  await tx.sale.update({
    where:
      action === "release"
        ? {
            ...where,
            token: hash(b.code!),
            expiry: { gt: new Date() },
            released: false,
          }
        : where,
    data: s,
  });
  await revision(tx, s.id, "order", version, present(s));
  await audit(tx, user.id, action, s.id, "allowed", version);
  return {
    sale: present(s),
    code,
    validUntil: code ? s.expiry?.toISOString() : undefined,
  };
}
