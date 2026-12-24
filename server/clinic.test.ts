import { test, expect, beforeAll, afterAll, vi } from "vitest";
import { TOTP, Secret } from "otpauth";
import request from "supertest";
import { createHmac, randomUUID } from "node:crypto";
import { createApp } from "./api";
import { db, hash, random, password as digestPassword } from "./core";
import { validate } from "./preferences";
import { origin, receive } from "../src/boundary";
let app: Awaited<ReturnType<typeof createApp>>;
const keys: Record<string, string> = {};
beforeAll(async () => {
  if (
    process.env.SYNTHETIC !== "true" ||
    !process.env.DATABASE_URL?.includes("127.0.0.1:55432/specaura_test_")
  )
    throw Error("Synthetic DB required");
  app = await createApp();
  for (const frame of [1, 2]) {
    await db.$transaction([
      db.frame.update({
        where: { id: frame },
        data: { stock: { increment: 1 }, version: { increment: 1 } },
      }),
      db.receipt.create({
        data: {
          id: randomUUID(),
          supplier: "Test fixture",
          frame,
          quantity: 1,
        },
      }),
    ]);
  }
  for (const actor of [
    "customer",
    "guest2",
    "clinical",
    "release",
    "inventory",
    "cashier",
    "quality",
  ]) {
    const key = random();
    keys[actor] = key;
    await db.session.create({
      data: { id: hash(key), actor, expires: new Date(Date.now() + 60000) },
    });
  }
});
afterAll(async () => {
  await db.session.deleteMany({
    where: { id: { in: Object.values(keys).map(hash) } },
  });
  await app?.close();
  await db.$disconnect();
});
function post(role: string, b: object) {
  return request(app.getHttpServer())
    .post("/api/command")
    .set("origin", "http://127.0.0.1:5183")
    .set("Cookie", "spec_session=" + keys[role])
    .send({
      ...("action" in b && b.action === "label" ? {} : { patient: "customer" }),
      ...b,
    });
}
test("registration enforces customer ownership and prevents duplicate or privileged signups", async () => {
  const id = "signup_" + random().slice(0, 16);
  const payload = { action: "register", id, password: random() };
  function register(fields: object) {
    return request(app.getHttpServer())
      .post("/api/command")
      .set("origin", "http://127.0.0.1:5183")
      .send({ ...payload, ...fields });
  }
  await register({ role: "admin" }).expect(403);
  await register({ password: "short" }).expect(403);
  const responses = await Promise.all([register({}), register({})]);
  expect(responses.map((r) => r.status).sort()).toEqual([201, 403]);
  const created = responses.find((r) => r.status === 201)!;
  const cookie = created.headers["set-cookie"][0].split(";")[0];
  const call = (body: object) =>
    request(app.getHttpServer())
      .post("/api/command")
      .set("origin", "http://127.0.0.1:5183")
      .set("Cookie", cookie)
      .send(body);
  const me = (await call({ action: "me" }).expect(201)).body;
  expect(me.role).toBe("customer");
  expect(me.patients).toEqual([{ id }]);
  await call({ action: "read", patient: "guest2" }).expect(403);
  await call({ action: "settings" }).expect(403);
  await call({ action: "logout" }).expect(201);
  await call({ action: "read", patient: id }).expect(401);
  await db.$transaction([
    db.patient.delete({ where: { id, owner: id } }),
    db.staff.delete({ where: { id, role: "customer" } }),
  ]);
});
test("MFA is required and cannot be reused", async () => {
  const id = "mfa_" + random().slice(0, 16);
  const password = random();
  const secret = new Secret().base32;
  process.env["MFA_" + id] = secret;
  await db.staff.create({
    data: { id, password: digestPassword(password), role: "admin" },
  });
  const otp = new TOTP({ secret }).generate();
  await post("anonymous", { action: "login", id, password, otp: "" }).expect(
    403,
  );
  const success = await post("anonymous", {
    action: "login",
    id,
    password,
    otp,
  }).expect(201);
  expect(success.headers["set-cookie"][0]).toContain("HttpOnly");
  await post("anonymous", { action: "login", id, password, otp }).expect(403);
  await db.session.deleteMany({ where: { actor: id } });
  await db.staff.delete({ where: { id } });
  delete process.env["MFA_" + id];
});
test("object access, duty separation, corrections, outage, replay and release race", async () => {
  await post("guest2", { action: "read" }).expect(403);
  let sale = (
    await post("customer", { action: "quote", frame: 1, rx: true }).expect(201)
  ).body.sale;
  const act = (role: string, action: string, fields = {}) =>
    post(role, { action, id: sale.id, version: sale.version, ...fields });
  async function run(role: string, action: string, fields = {}) {
    const response = await act(role, action, fields).expect(201);
    sale = response.body.sale;
    return response.body.code;
  }
  await act("customer", "accept").expect(403);
  await act("cashier", "approve", { sphere: [1, 2] }).expect(403);
  await run("clinical", "approve", { sphere: [1, 2] });
  await run("customer", "accept");
  await run("cashier", "cash", { key: randomUUID(), amount: sale.total });
  await run("inventory", "prepare");
  await run("quality", "quality", { checks: [true, true, true] });
  await run("customer", "rename", { text: "Synthetic" });
  expect(sale.quality).toBe(true);
  const old = await run("customer", "issue");
  await run("clinical", "correct", { sphere: [2, 3] });
  expect(sale.quality).toBe(false);
  expect(sale.paid).toBe(sale.total);
  await act("release", "release", { code: old }).expect(403);
  await run("clinical", "approve");
  await run("inventory", "prepare");
  await run("quality", "quality", { checks: [true, true, true] });
  const code = await run("customer", "issue");
  const outage = vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(Error());
  await act("release", "release", { code }).expect(403);
  outage.mockRestore();
  const race = await Promise.all([
    act("clinical", "correct", { sphere: [3, 4] }),
    act("release", "release", { code }),
  ]);
  expect(race.filter((r) => r.status === 201)).toHaveLength(1);
  sale = race.find((r) => r.status === 201)!.body.sale;
  await act("release", "release", { code }).expect(403);
  if (!sale.released) {
    await run("clinical", "approve");
    await run("inventory", "prepare");
    await run("quality", "quality", { checks: [true, true, true] });
    const next = await run("customer", "issue");
    await run("release", "release", { code: next });
    await act("release", "release", { code: next }).expect(403);
  }
});
test("signed events deduplicate and reconcile", async () => {
  const secret = random();
  process.env.PAYMONGO_WEBHOOK_SECRET = secret;
  const intent = "pi_" + random();
  let sale = (
    await post("customer", { action: "quote", frame: 2, rx: false }).expect(201)
  ).body.sale;
  sale = (
    await post("customer", {
      action: "accept",
      id: sale.id,
      version: sale.version,
    }).expect(201)
  ).body.sale;
  await post("cashier", {
    action: "intent",
    id: sale.id,
    version: sale.version,
    text: intent,
    amount: sale.total,
  }).expect(201);
  const send = (id: string, amount: number, key = secret) => {
    const data = JSON.stringify({
      data: {
        id,
        attributes: {
          type: "payment.paid",
          livemode: false,
          data: {
            id: "pay_" + intent,
            attributes: {
              status: "paid",
              payment_intent_id: intent,
              livemode: false,
              currency: "PHP",
              amount,
            },
          },
        },
      },
    });
    const t = Math.floor(Date.now() / 1000);
    const te = createHmac("sha256", key)
      .update(t + "." + data)
      .digest("hex");
    return request(app.getHttpServer())
      .post("/api/webhook")
      .set("Content-Type", "application/json")
      .set("paymongo-signature", "t=" + t + ",te=" + te)
      .send(data);
  };
  const id = "evt_" + random();
  await send(id, 100, "forged").expect(403);
  await send("evt_" + random(), 100).expect(201, { held: true });
  await send(id, sale.total * 100).expect(201, { received: true });
  await send(id, sale.total * 100).expect(201, { held: true });
  expect(await db.payment.count({ where: { sale: sale.id } })).toBe(1);
});
test("challenge replay, withdrawal and message schema", async () => {
  const grant = async () =>
    (
      await post("customer", {
        action: "consent",
        terms: true,
        privacy: true,
        notice: "1",
      }).expect(201)
    ).body.challenge;
  const challenge = await grant();
  const data = { challenge, label: "warm" };
  const source = {} as Window;
  const msg = { source, origin, data } as MessageEvent;
  expect(receive(msg, source, challenge)).toEqual(data);
  expect(
    receive(
      { ...msg, origin: "https://invalid" } as MessageEvent,
      source,
      challenge,
    ),
  ).toBeUndefined();
  expect(
    receive(
      { ...msg, data: { ...data, frame: "pixels" } } as MessageEvent,
      source,
      challenge,
    ),
  ).toBeUndefined();
  await post("customer", {
    action: "label",
    ...data,
    patient: "customer",
  }).expect(403);
  await post("customer", { action: "label", ...data }).expect(201);
  await post("customer", { action: "label", ...data }).expect(403);
  const old = await grant();
  const current = await grant();
  await post("customer", { action: "withdraw", challenge: old }).expect(201);
  await post("customer", {
    action: "label",
    challenge: current,
    label: "cool",
  }).expect(201);
  const second = await grant();
  await post("customer", { action: "withdraw", challenge: second }).expect(201);
  await post("customer", {
    action: "label",
    challenge: second,
    label: "warm",
  }).expect(403);
});
test("rank constraints", async () => {
  for (const raw of [
    [{ id: 1, score: Infinity }],
    [{ id: 2, score: 1 }],
    [
      { id: 1, score: 1 },
      { id: 1, score: 2 },
    ],
  ])
    expect(() => validate(raw, [1])).toThrow();
  const query = { action: "rank", budget: 2500, progressive: true, ids: [] };
  const first = (await post("customer", query).expect(201)).body;
  expect(first).toEqual((await post("customer", query)).body);
  expect(first.ranked.length).toBeGreaterThan(0);
  for (const row of first.ranked) {
    const f = await db.frame.findUniqueOrThrow({ where: { id: row.id } });
    expect(
      f.active &&
        f.progressive &&
        f.stock > 0 &&
        (f.product as any).price <= 2500,
    ).toBe(true);
  }
});

test("material changes hold accepted payments until reviewed without double allocation", async () => {
  const frame = 38;
  const before = await db.frame.findUniqueOrThrow({ where: { id: frame } });
  let sale = (
    await post("customer", { action: "quote", frame, rx: true }).expect(201)
  ).body.sale;
  const act = (role: string, action: string, fields = {}) =>
    post(role, { action, id: sale.id, version: sale.version, ...fields });
  async function run(role: string, action: string, fields = {}) {
    const response = await act(role, action, fields).expect(201);
    sale = response.body.sale;
    return response.body.code;
  }
  await run("clinical", "approve", { sphere: [-1, -1] });
  await run("customer", "accept");
  const first = Math.ceil(sale.total / 2);
  await run("cashier", "cash", { key: randomUUID(), amount: first });
  await run("cashier", "intent", {
    text: "pi_material",
    amount: sale.total - first,
  });
  await run("inventory", "prepare");
  await run("clinical", "material", { text: "Updated lens material" });
  expect(sale).toMatchObject({
    paid: first,
    accepted: false,
    allocated: true,
    work: false,
    paymentReview: true,
  });
  const linked = await db.intent.findUniqueOrThrow({
    where: { id: "pi_material" },
  });
  expect(linked.expires.getTime()).toBeLessThanOrEqual(Date.now());
  await act("cashier", "reconcile", { amount: first }).expect(403);
  await act("inventory", "prepare").expect(403);
  await run("customer", "accept");
  await act("customer", "reconcile", { amount: first }).expect(403);
  await act("cashier", "reconcile", { amount: first - 1 }).expect(403);
  await act("cashier", "cash", { key: randomUUID(), amount: 1 }).expect(403);
  await act("inventory", "prepare").expect(403);
  await run("cashier", "reconcile", { amount: first });
  expect(sale).toMatchObject({ paid: first, paymentReview: false });
  await act("cashier", "reconcile", { amount: first }).expect(403);
  await run("cashier", "cash", {
    key: randomUUID(),
    amount: sale.total - first,
  });
  await run("inventory", "prepare");
  await run("quality", "quality", { checks: [true, true, true] });
  const code = await run("customer", "issue");
  await run("release", "release", { code });
  expect(sale.released).toBe(true);
  expect(
    (await db.frame.findUniqueOrThrow({ where: { id: frame } })).stock,
  ).toBe(before.stock - 1);
  expect(await db.payment.count({ where: { sale: sale.id } })).toBe(2);
  expect(
    await db.revision.count({
      where: { kind: "acceptance", subject: sale.id },
    }),
  ).toBe(2);
});
