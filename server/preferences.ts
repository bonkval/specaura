import { z } from "zod";
import { type Tx, requireCheck, hash, random, audit } from "./core";
import { tone, result } from "../src/boundary";
const style = z.object({
  tone: tone.optional(),
  shape: z.enum(["round", "oval", "square", "heart"]).optional(),
  contrast: z.enum(["low", "high"]).optional(),
  ids: z.array(z.int().positive()).max(4),
});
const candidates = z.array(
  z.object({ id: z.int(), score: z.number().finite() }).strict(),
);
export function validate(raw: unknown, ids: number[]) {
  const ranked = candidates.parse(raw);
  requireCheck(
    ranked.length === ids.length &&
      new Set(ranked.map((r) => r.id)).size === ids.length &&
      ranked.every((r) => ids.includes(r.id)),
  );
  return ranked.sort((a, b) => b.score - a.score || a.id - b.id);
}
export async function preferences(
  tx: Tx,
  owner: string,
  session: string,
  b: any,
) {
  switch (b.action) {
    case "consent": {
      requireCheck(b.notice === "1" && b.terms === true && b.privacy === true);
      const challenge = random();
      const receipt = {
        challenge: hash(challenge),
        notice: "1",
        purpose: "try-on",
        withdrawn: false,
        at: new Date(),
        expires: new Date(Date.now() + 1800000),
      };
      await tx.consent.upsert({
        where: { session },
        create: { session, ...receipt },
        update: receipt,
      });
      await audit(tx, owner, "consent", "try-on", "allowed", 1);
      return { challenge };
    }
    case "withdraw": {
      const challenge = z.string().length(64).parse(b.challenge);
      const changed = await tx.consent.updateMany({
        where: { session, challenge: hash(challenge) },
        data: { withdrawn: true, challenge: null },
      });
      if (changed.count)
        await audit(tx, owner, "withdraw", "try-on", "allowed", 1);
      return { ok: true };
    }
    case "label": {
      const { action, ...data } = b;
      const message = result.parse(data);
      requireCheck(
        (
          await tx.consent.updateMany({
            where: {
              session,
              challenge: hash(message.challenge),
              withdrawn: false,
              expires: { gt: new Date() },
            },
            data: { challenge: null, withdrawn: true },
          })
        ).count === 1,
      );
      return { label: message.label };
    }
    case "passport":
      return {
        saved: (await tx.passport.findUnique({ where: { owner } }))?.data,
      };
    case "delete":
      return tx.passport.deleteMany({ where: { owner } });
    case "save": {
      const data = style.parse(b);
      requireCheck(
        (await tx.frame.count({
          where: { active: true, id: { in: data.ids } },
        })) === data.ids.length,
      );
      return tx.passport.upsert({
        where: { owner },
        create: { owner, data },
        update: { data },
      });
    }
    case "rate": {
      requireCheck(b.research === true);
      const data = z
        .object({ frame: z.int(), rating: z.int().min(1).max(5) })
        .parse(b);
      await tx.frame.findUniqueOrThrow({
        where: { id: data.frame, active: true },
      });
      return tx.revision.create({
        data: { subject: random(), kind: "rating", version: 1, data },
      });
    }
    case "rank": {
      const prefs = style
        .extend({ budget: z.number().positive(), progressive: z.boolean() })
        .parse(b);
      const rows = await tx.frame.findMany({
        where: {
          active: true,
          stock: { gt: 0 },
          ...(prefs.progressive ? { progressive: true } : {}),
        },
      });
      const filtered = rows.filter(
        (r) => (r.product as any).price <= prefs.budget,
      );
      const features = filtered.map((r) => {
        const p = r.product as any;
        const warm =
          parseInt(p.hex.slice(1, 3), 16) > parseInt(p.hex.slice(5), 16);
        const match =
          prefs.tone === "warm" ? warm : prefs.tone === "cool" ? !warm : false;
        return {
          id: r.id,
          features: [
            Number(match),
            Number(prefs.ids.includes(r.id)),
            1 - p.price / prefs.budget,
          ],
        };
      });
      let ranked;
      try {
        const res = await fetch("http://127.0.0.1:8100/rank", {
          method: "POST",
          body: JSON.stringify(features),
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(600),
        });
        requireCheck(res.ok);
        ranked = validate(
          await res.json(),
          filtered.map((r) => r.id),
        );
      } catch {
        ranked = features
          .map(({ id, features: [tone, selected, value] }) => ({
            id,
            score: tone + selected + value,
          }))
          .sort((a, b) => b.score - a.score || a.id - b.id);
      }
      return {
        ranked: ranked.map((r) => ({
          ...r,
          reason: "In stock and within your frame budget.",
        })),
      };
    }
  }
  throw Error();
}
