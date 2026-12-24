import { clinicTasks } from "./accounts";
import { db, password } from "./core";
import { existsSync } from "node:fs";
import { catalogSize, variantFor } from "../src/variants";
export const roles = [
  "customer",
  "clinical",
  "cashier",
  "inventory",
  "quality",
  "release",
  "export",
  "admin",
  "service",
];
await db.$transaction(async (tx) => {
  await tx.policy.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      version: 1,
      matrix: {
        rx: ["clinical", "work", "quality"],
        material: ["work", "quality"],
        name: [],
      },
    },
  });
  for (let id = 1; id <= catalogSize; id++) {
    const base = variantFor(id);

    const glbSlot = id <= 12 ? "/frames/" + id + ".glb" : null;
    const product = {
      ...base,
      lensWidthMm: base.lensWidthMm ?? 49 + (id % 6),
      bridgeMm: base.bridgeMm ?? 16 + (id % 4),
      templeMm: base.templeMm ?? 135 + (id % 3) * 5,
      glbSlot,
      hasGlbModel: !!glbSlot && existsSync("public" + glbSlot),
      proceduralPreview: true,
    };
    await tx.frame.upsert({
      where: { id },
      update: {},
      create: {
        id,
        product,
        stock: base.stock,
        progressive: base.progressive ?? id % 3 !== 0,
      },
    });
    await tx.receipt.upsert({
      where: { id: "seed-" + id },
      update: {},
      create: {
        id: "seed-" + id,
        supplier: "Synthetic Optical",
        frame: id,
        quantity: base.stock,
      },
    });
  }
  if (process.env.SYNTHETIC === "true") {
    for (const id of [...roles, "guest2"]) {
      const secret = process.env["PASS_" + id];
      if (!secret) throw Error("Missing seed credentials");
      await tx.staff.upsert({
        where: { id },
        update: {},
        create: {
          id,
          password: password(secret),
          role: id === "guest2" ? "customer" : id,
        },
      });
    }
    for (const owner of ["customer", "guest2"])
      await tx.patient.upsert({
        where: { id: owner },
        update: {},
        create: {
          id: owner,
          owner,
          name: "Sample " + owner,
          tasks: clinicTasks,
        },
      });
  }
});
await db.$disconnect();
