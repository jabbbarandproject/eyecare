import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../utils/ApiError.js";
import { generateOrderNumber } from "../../utils/ids.js";
import { round2, toNumber } from "../../utils/money.js";
import { buildPaginationMeta, getPagination } from "../../utils/pagination.js";
import { evaluatePromo } from "../promos/promo.service.js";
import { assertPaddleConfigured, createPaddleTransaction } from "../payments/payment.service.js";
import type {
  AdminOrderQuery,
  CreateOrderBody,
  UpdateOrderStatusBody,
  UpdatePaymentStatusBody,
} from "./order.validation.js";

const orderInclude = {
  items: { orderBy: { createdAt: "asc" as const } },
  statusHistory: {
    orderBy: { createdAt: "desc" as const },
    include: {
      changedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
    },
  },
} as const;

const allowedTransitions: Record<string, string[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "REFUNDED"],
  DELIVERED: ["REFUNDED"],
  CANCELLED: [],
  REFUNDED: [],
};

function estimatedDeliveryRange(daysMin = 3, daysMax = 5): string {
  const now = new Date();
  const min = new Date(now);
  const max = new Date(now);
  min.setDate(now.getDate() + daysMin);
  max.setDate(now.getDate() + daysMax);

  const format = (date: Date) =>
    date.toLocaleDateString("en-US", { month: "short", day: "numeric" });

  return `${format(min)} – ${format(max)}`;
}

async function getShippingSettings(): Promise<{ freeThreshold: number; fee: number }> {
  const setting = await prisma.setting.findUnique({ where: { key: "shipping" } });
  const value = (setting?.value ?? {}) as Record<string, unknown>;

  return {
    freeThreshold: toNumber(value.freeThreshold ?? 150),
    fee: toNumber(value.fee ?? 9.95),
  };
}

async function getTaxPercent(): Promise<number> {
  const setting = await prisma.setting.findUnique({ where: { key: "tax" } });
  const value = (setting?.value ?? {}) as Record<string, unknown>;
  return toNumber(value.percent ?? 0);
}

/** Payment methods the owner enabled in Admin → Settings (both on by default). */
async function assertPaymentMethodEnabled(method: "CARD" | "COD") {
  const setting = await prisma.setting.findUnique({ where: { key: "payment" } });
  const value = (setting?.value ?? {}) as Record<string, unknown>;
  const enabled = method === "CARD" ? value.cardEnabled !== false : value.codEnabled !== false;

  if (enabled && method === "CARD") {
    // Card payments go through Paddle, so its keys must be configured too.
    assertPaddleConfigured();
  }

  if (!enabled) {
    throw ApiError.badRequest(
      method === "CARD"
        ? "Card payments are not available right now. Please choose another payment method."
        : "Cash on delivery is not available right now. Please choose another payment method.",
    );
  }
}

export async function createOrder(input: CreateOrderBody) {
  await assertPaymentMethodEnabled(input.paymentMethod);

  // Merge duplicate line items so stock is checked against the real quantity.
  const quantityByProduct = new Map<string, number>();
  for (const item of input.items) {
    quantityByProduct.set(
      item.productId,
      (quantityByProduct.get(item.productId) ?? 0) + item.qty,
    );
  }

  const productIds = [...quantityByProduct.keys()];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, status: "ACTIVE" },
    include: {
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });

  if (products.length !== productIds.length) {
    const found = new Set(products.map((product) => product.id));
    const missing = productIds.filter((id) => !found.has(id));
    throw ApiError.badRequest("Some products are unavailable", { productIds: missing });
  }

  for (const product of products) {
    const qty = quantityByProduct.get(product.id)!;
    if (product.stock < qty) {
      throw ApiError.conflict(
        `${product.name} only has ${product.stock} item(s) in stock`,
      );
    }
  }

  const lineItems = products.map((product) => ({
    product,
    qty: quantityByProduct.get(product.id)!,
  }));

  const subtotal = round2(
    lineItems.reduce(
      (sum, line) => sum + toNumber(line.product.price) * line.qty,
      0,
    ),
  );

  const promoResult = input.promoCode
    ? await evaluatePromo(input.promoCode, subtotal)
    : null;
  const discount = promoResult?.discount ?? 0;

  const shippingSettings = await getShippingSettings();
  const shipping =
    subtotal >= shippingSettings.freeThreshold ? 0 : round2(shippingSettings.fee);

  const taxPercent = await getTaxPercent();
  const tax = round2(((subtotal - discount) * taxPercent) / 100);
  const total = round2(Math.max(subtotal - discount + shipping + tax, 0));

  const order = await prisma.$transaction(async (tx) => {
    for (const line of lineItems) {
      const updated = await tx.product.updateMany({
        where: { id: line.product.id, stock: { gte: line.qty } },
        data: { stock: { decrement: line.qty } },
      });

      if (updated.count === 0) {
        throw ApiError.conflict(
          `${line.product.name} went out of stock while placing the order`,
        );
      }
    }

    if (promoResult) {
      await tx.promoCode.update({
        where: { id: promoResult.promo.id },
        data: { usedCount: { increment: 1 } },
      });
    }

    return tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        customerName: input.shippingAddress.fullName,
        customerEmail: input.shippingAddress.email.toLowerCase(),
        customerPhone: input.shippingAddress.phone,
        status: "PENDING",
        paymentStatus: "PENDING",
        paymentMethod: input.paymentMethod,
        subtotal,
        discount,
        shipping,
        tax,
        total,
        promoCode: promoResult?.promo.code ?? null,
        promoCodeId: promoResult?.promo.id ?? null,
        shippingAddress: {
          address: input.shippingAddress.address,
          city: input.shippingAddress.city,
          zip: input.shippingAddress.zip || null,
          country: input.shippingAddress.country,
        } satisfies Prisma.InputJsonValue,
        estimatedDelivery: estimatedDeliveryRange(),
        notes: input.notes?.trim() || null,
        items: {
          create: lineItems.map((line) => ({
            productId: line.product.id,
            name: line.product.name,
            image: line.product.images?.[0]?.url ?? null,
            colorway: line.product.colorway,
            price: line.product.price,
            qty: line.qty,
          })),
        },
        statusHistory: {
          create: {
            status: "PENDING",
            note: input.paymentMethod === "CARD" ? "Order placed — awaiting card payment" : "Order placed",
          },
        },
      },
      include: orderInclude,
    });
  });

  if (input.paymentMethod !== "CARD") {
    return { ...order, payment: null };
  }

  try {
    const transactionId = await createPaddleTransaction(order);
    return {
      ...order,
      paddleTransactionId: transactionId,
      payment: { provider: "paddle" as const, transactionId },
    };
  } catch (error) {
    // Paddle could not start the payment: undo the order so stock and promo usage are restored.
    await discardUnpaidOrder(order.id);
    throw error;
  }
}

/** Removes an order that never reached payment and puts its stock back. */
export async function discardUnpaidOrder(orderId: string) {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) return;

    for (const item of order.items) {
      if (!item.productId) continue;
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { increment: item.qty } },
      });
    }
    if (order.promoCodeId) {
      await tx.promoCode.update({
        where: { id: order.promoCodeId },
        data: { usedCount: { decrement: 1 } },
      });
    }
    await tx.order.delete({ where: { id: orderId } });
  });
}

/**
 * What a guest sees when tracking an order. Excludes internal ids and who on
 * the admin side changed each status.
 */
const publicOrderSelect = {
  orderNumber: true,
  status: true,
  paymentStatus: true,
  paymentMethod: true,
  subtotal: true,
  discount: true,
  shipping: true,
  tax: true,
  total: true,
  promoCode: true,
  customerName: true,
  customerEmail: true,
  customerPhone: true,
  shippingAddress: true,
  estimatedDelivery: true,
  notes: true,
  paidAt: true,
  createdAt: true,
  updatedAt: true,
  items: {
    orderBy: { createdAt: "asc" as const },
    select: { productId: true, name: true, image: true, colorway: true, price: true, qty: true },
  },
  statusHistory: {
    orderBy: { createdAt: "desc" as const },
    // Notes added with a status change are shown to the customer (e.g. a courier tracking number).
    select: { status: true, note: true, createdAt: true },
  },
} as const;

export async function trackOrder(orderNumber: string, email: string) {
  const order = await prisma.order.findUnique({
    where: { orderNumber: orderNumber.trim().toUpperCase() },
    select: publicOrderSelect,
  });

  if (!order) throw ApiError.notFound("Order not found");

  if (order.customerEmail.toLowerCase() !== email.trim().toLowerCase()) {
    throw ApiError.notFound("Order not found");
  }

  return order;
}

export async function listAdminOrders(query: AdminOrderQuery) {
  const { page, limit, skip, take } = getPagination(query);
  const where: Prisma.OrderWhereInput = {};

  if (query.status) where.status = query.status;
  if (query.paymentStatus) where.paymentStatus = query.paymentStatus;

  if (query.search) {
    where.OR = [
      { orderNumber: { contains: query.search, mode: "insensitive" } },
      { customerName: { contains: query.search, mode: "insensitive" } },
      { customerEmail: { contains: query.search, mode: "insensitive" } },
      { customerPhone: { contains: query.search } },
    ];
  }

  if (query.from || query.to) {
    where.createdAt = {
      ...(query.from ? { gte: new Date(query.from) } : {}),
      ...(query.to ? { lte: new Date(query.to) } : {}),
    };
  }

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: orderInclude,
    }),
    prisma.order.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getOrderAdmin(id: string) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: orderInclude,
  });

  if (!order) throw ApiError.notFound("Order not found");
  return order;
}

export async function updateOrderStatus(
  id: string,
  input: UpdateOrderStatusBody,
  changedById: string,
) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });

  if (!order) throw ApiError.notFound("Order not found");
  if (order.status === input.status) return order;

  const allowed = allowedTransitions[order.status] ?? [];
  if (!allowed.includes(input.status)) {
    throw ApiError.badRequest(
      `Cannot move an order from ${order.status} to ${input.status}`,
    );
  }

  await prisma.$transaction(async (tx) => {
    if (input.status === "CANCELLED") {
      for (const item of order.items) {
        if (!item.productId) continue;
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.qty } },
        });
      }

      if (order.promoCodeId) {
        await tx.promoCode.update({
          where: { id: order.promoCodeId },
          data: { usedCount: { decrement: 1 } },
        });
      }
    }

    await tx.order.update({
      where: { id },
      data: { status: input.status },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: id,
        status: input.status,
        note: input.note?.trim() || null,
        changedById,
      },
    });
  });

  return getOrderAdmin(id);
}

export async function updatePaymentStatus(
  id: string,
  input: UpdatePaymentStatusBody,
  changedById: string,
) {
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) throw ApiError.notFound("Order not found");

  await prisma.$transaction([
    prisma.order.update({
      where: { id },
      data: { paymentStatus: input.paymentStatus },
    }),
    prisma.orderStatusHistory.create({
      data: {
        orderId: id,
        status: order.status,
        note: `Payment marked ${input.paymentStatus}`,
        changedById,
      },
    }),
  ]);

  return getOrderAdmin(id);
}
