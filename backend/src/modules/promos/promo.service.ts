import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../utils/ApiError.js";
import { round2, toNumber } from "../../utils/money.js";
import type {
  CreatePromoBody,
  UpdatePromoBody,
  ValidatePromoBody,
} from "./promo.validation.js";

/**
 * Validates a promo code against the current cart subtotal and returns the
 * discount amount. Shared by the public "validate" endpoint and order creation.
 */
export async function evaluatePromo(code: string, subtotal: number) {
  const promo = await prisma.promoCode.findUnique({
    where: { code: code.trim().toUpperCase() },
  });

  if (!promo || !promo.isActive) {
    throw ApiError.badRequest("Invalid or inactive promo code");
  }

  const now = new Date();
  if (promo.startsAt && promo.startsAt > now) {
    throw ApiError.badRequest("This promo code is not active yet");
  }
  if (promo.expiresAt && promo.expiresAt < now) {
    throw ApiError.badRequest("This promo code has expired");
  }
  if (promo.usageLimit !== null && promo.usedCount >= promo.usageLimit) {
    throw ApiError.badRequest("This promo code has reached its usage limit");
  }
  if (subtotal < toNumber(promo.minSubtotal)) {
    throw ApiError.badRequest(
      `This promo code requires a minimum subtotal of $${toNumber(promo.minSubtotal).toFixed(2)}`,
    );
  }

  let discount =
    promo.type === "PERCENTAGE"
      ? (subtotal * toNumber(promo.value)) / 100
      : toNumber(promo.value);

  if (promo.maxDiscount !== null) {
    discount = Math.min(discount, toNumber(promo.maxDiscount));
  }

  return {
    promo,
    discount: round2(Math.min(discount, subtotal)),
  };
}

export async function validatePromo(input: ValidatePromoBody) {
  const { promo, discount } = await evaluatePromo(input.code, input.subtotal);

  return {
    code: promo.code,
    description: promo.description,
    type: promo.type,
    value: toNumber(promo.value),
    minSubtotal: toNumber(promo.minSubtotal),
    maxDiscount:
      promo.maxDiscount === null ? null : toNumber(promo.maxDiscount),
    discount,
  };
}

export function listAdminPromos() {
  return prisma.promoCode.findMany({ orderBy: { createdAt: "desc" } });
}

export async function getAdminPromo(id: string) {
  const promo = await prisma.promoCode.findUnique({ where: { id } });
  if (!promo) throw ApiError.notFound("Promo code not found");
  return promo;
}

export async function createPromo(input: CreatePromoBody) {
  const code = input.code.trim().toUpperCase();

  const existing = await prisma.promoCode.findUnique({ where: { code } });
  if (existing) throw ApiError.conflict("A promo code with this code already exists");

  return prisma.promoCode.create({
    data: {
      code,
      description: input.description?.trim() || null,
      type: input.type,
      value: input.value,
      minSubtotal: input.minSubtotal ?? 0,
      maxDiscount: input.maxDiscount ?? null,
      startsAt: input.startsAt ? new Date(input.startsAt) : null,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      usageLimit: input.usageLimit ?? null,
      isActive: input.isActive ?? true,
    },
  });
}

export async function updatePromo(id: string, input: UpdatePromoBody) {
  const existing = await prisma.promoCode.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound("Promo code not found");

  let code = input.code?.trim().toUpperCase();
  if (code && code !== existing.code) {
    const duplicate = await prisma.promoCode.findUnique({ where: { code } });
    if (duplicate) throw ApiError.conflict("A promo code with this code already exists");
  }

  return prisma.promoCode.update({
    where: { id },
    data: {
      code,
      description:
        input.description === undefined ? undefined : input.description?.trim() || null,
      type: input.type,
      value: input.value,
      minSubtotal: input.minSubtotal,
      maxDiscount:
        input.maxDiscount === undefined ? undefined : input.maxDiscount,
      startsAt: input.startsAt === undefined ? undefined : input.startsAt ? new Date(input.startsAt) : null,
      expiresAt: input.expiresAt === undefined ? undefined : input.expiresAt ? new Date(input.expiresAt) : null,
      usageLimit: input.usageLimit === undefined ? undefined : input.usageLimit,
      isActive: input.isActive,
    },
  });
}

export async function deletePromo(id: string) {
  const promo = await prisma.promoCode.findUnique({
    where: { id },
    include: { _count: { select: { orders: true } } },
  });

  if (!promo) throw ApiError.notFound("Promo code not found");

  if (promo._count.orders > 0) {
    await prisma.promoCode.update({ where: { id }, data: { isActive: false } });
    return {
      message: "Promo code is referenced by orders and was deactivated instead of deleted",
    };
  }

  await prisma.promoCode.delete({ where: { id } });
  return { message: "Promo code deleted successfully" };
}
