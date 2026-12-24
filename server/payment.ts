import { createHmac, timingSafeEqual } from "node:crypto";
import type { Sale } from "@prisma/client";
import { z } from "zod";
import { Tx, atomic, audit, requireCheck } from "./core";
import { present, revision } from "./sales";
export async function credit(
  tx: Tx,
  s: Sale,
  id: string,
  amount: number,
  source: string,
) {
  requireCheck(
    s.accepted &&
      !s.paymentReview &&
      s.clinical &&
      !s.released &&
      amount > 0 &&
      s.paid + amount <= s.total,
  );
  s.paid += amount;
  if (!s.allocated && s.paid >= Math.ceil(s.total / 2)) {
    const quote = await tx.revision.findFirstOrThrow({
      where: { subject: s.id, kind: "quotation" },
      orderBy: { version: "desc" },
    });
    await tx.frame.update({
      where: {
        id: s.frame,
        active: true,
        stock: { gt: 0 },
        ...((quote.data as any).lens === 2 ? { progressive: true } : {}),
      },
      data: { stock: { decrement: 1 }, version: { increment: 1 } },
    });
    s.allocated = true;
    await revision(tx, s.id, "allocation", s.version + 1, { frame: s.frame });
  }
  await tx.payment.create({ data: { id, sale: s.id, amount, source } });
  await revision(tx, s.id, "ledger", s.version + 1, {
    amount,
    source,
    balance: s.total - s.paid,
  });
}
export function verify(raw: Buffer, signature: string, secret: string) {
  const fields = Object.fromEntries(
    signature.split(",").map((s) => s.trim().split("=")),
  );
  requireCheck(
    secret &&
      /^\d+$/.test(fields.t) &&
      /^[0-9a-f]{64}$/.test(fields.te) &&
      Math.abs(Date.now() / 1000 - Number(fields.t)) < 300,
  );
  const expected = createHmac("sha256", secret)
    .update(fields.t + ".")
    .update(raw)
    .digest();
  requireCheck(timingSafeEqual(expected, Buffer.from(fields.te, "hex")));
}
export async function webhook(raw: Buffer, signature: string) {
  verify(raw, signature, process.env.PAYMONGO_WEBHOOK_SECRET || "");
  const event = JSON.parse(raw.toString()).data;
  const id = z
    .string()
    .regex(/^evt_[\w-]{1,128}$/)
    .parse(event.id);
  return atomic(async (tx) => {
    async function flag(reason: string) {
      await tx.review.create({ data: { event: id, reason } });
      await audit(tx, "paymongo", "webhook", id, "held", 0);
      return { held: true };
    }
    if (
      !(await tx.event.createMany({ data: [{ id }], skipDuplicates: true }))
        .count
    )
      return flag("duplicate");
    const a = event.attributes;
    const payment = a?.data;
    const p = payment?.attributes;
    if (
      a?.type !== "payment.paid" ||
      a.livemode !== false ||
      p?.status !== "paid" ||
      p.livemode !== false ||
      p.currency !== "PHP" ||
      typeof p.payment_intent_id !== "string" ||
      !/^pay_[\w-]+$/.test(payment.id)
    )
      return flag("unexpected event");
    const intent = await tx.intent.findUnique({
      where: { id: p.payment_intent_id },
    });
    if (
      !intent ||
      intent.used ||
      intent.expires <= new Date() ||
      intent.amount * 100 !== p.amount ||
      (await tx.payment.findUnique({ where: { id: payment.id } }))
    )
      return flag("invalid or expired intent");
    const s = await tx.sale.findUniqueOrThrow({ where: { id: intent.sale } });
    const frame = await tx.frame.findUniqueOrThrow({ where: { id: s.frame } });
    const quote = await tx.revision.findFirstOrThrow({
      where: { subject: s.id, kind: "quotation" },
      orderBy: { version: "desc" },
    });
    if (
      !s.accepted ||
      s.paymentReview ||
      !s.clinical ||
      s.released ||
      s.paid + intent.amount > s.total ||
      !frame.active ||
      (!s.allocated && !frame.stock) ||
      ((quote.data as any).lens === 2 && !frame.progressive)
    )
      return flag("order conflict");
    await credit(tx, s, payment.id, intent.amount, "sandbox");
    await tx.intent.update({ where: { id: intent.id }, data: { used: true } });
    s.version++;
    await tx.sale.update({ where: { id: s.id }, data: s });
    await revision(tx, s.id, "order", s.version, present(s));
    await audit(tx, "paymongo", "payment", s.id, "allowed", s.version);
    return { received: true };
  });
}
