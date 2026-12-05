import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";

const PUBLIC_KEYS = ["store", "shipping", "tax", "social", "payment"] as const;

export async function getPublicSettings() {
  const rows = await prisma.setting.findMany({
    where: { key: { in: [...PUBLIC_KEYS] } },
  });

  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}

export async function getAllSettings() {
  const rows = await prisma.setting.findMany({ orderBy: { key: "asc" } });
  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}

export async function upsertSettings(settings: Record<string, unknown>) {
  await prisma.$transaction(
    Object.entries(settings).map(([key, value]) =>
      prisma.setting.upsert({
        where: { key },
        create: { key, value: value as Prisma.InputJsonValue },
        update: { value: value as Prisma.InputJsonValue },
      }),
    ),
  );

  return getAllSettings();
}
