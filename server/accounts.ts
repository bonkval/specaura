import { z } from "zod";
import { password, type Tx } from "./core";

export const clinicTasks = [
  "clinical",
  "cashier",
  "inventory",
  "quality",
  "release",
  "service",
];

const registration = z
  .object({
    action: z.literal("register"),
    id: z.string().regex(/^[A-Za-z0-9_]{3,48}$/),
    password: z
      .string()
      .min(12)
      .max(128)
      .refine((value) => value.trim().length > 0),
  })
  .strict();

export async function register(tx: Tx, body: unknown) {
  const input = registration.parse(body);
  const id = input.id;
  await tx.staff.create({
    data: { id, role: "customer", password: password(input.password) },
  });
  await tx.patient.create({
    data: {
      id,
      owner: id,
      name: id,
      tasks: process.env.SYNTHETIC === "true" ? clinicTasks : [],
    },
  });
  return id;
}
