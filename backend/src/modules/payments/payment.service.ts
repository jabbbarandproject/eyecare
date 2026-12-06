import crypto from "node:crypto";
import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";
import { isPaddleConfigured, paddlePublicConfig, paddleRequest } from "../../config/paddle.js";
import { ApiError } from "../../utils/ApiError.js";
import { toNumber } from "../../utils/money.js";

interface PaddleTransaction {
  id: string;
  status: string;
  currency_code?: string;
  custom_data?: Record<string, unknown> | null;
  details?: { totals?: { grand_total?: string; total?: string } } | null;
}

interface PaddleWebhookEvent {
  event_id: string;
  event_type: string;
  occurred_at?: string;
  data: PaddleTransaction;
}

/** Transactions Paddle can still collect payment on. */
const OPEN_TRANSACTION_STATUSES = new Set(["draft", "ready"]);

/** Signature timestamps older than this are rejected (replay protection). */
const WEBHOOK_TOLERANCE_SECONDS = 300;

export function getPaymentConfig() {
  return { paddle: paddlePublicConfig() };
}

export function assertPaddleConfigured() {
  if (!isPaddleConfigured) {
    throw ApiError.badRequest(
      "Card payments are not available right now. Please choose another payment method.",
    );
  }
}

/** Order totals are stored in major units; Paddle wants integer minor units as a string. */
function toMinorUnits(amount: unknown) {
  return String(Math.round(toNumber(amount) * 100));
}

/**
 * Creates a Paddle transaction that charges exactly the order total.
 * One non-catalog line item keeps it in sync with our own totals (items,
 * discount, delivery and tax are already calculated by the API), and
 * `tax_mode: internal` tells Paddle the amount already includes tax.
 */
export async function createPaddleTransaction(order: {
  id: string;
  orderNumber: string;
  total: unknown;
}) {
  assertPaddleConfigured();

  const transaction = await paddleRequest<PaddleTransaction>("POST", "/transactions", {
    items: [
      {
        quantity: 1,
        price: {
          description: `Lumen Eye Care order ${order.orderNumber}`,
          name: `Order ${order.orderNumber}`,
          unit_price: { amount: toMinorUnits(order.total), currency_code: env.PADDLE_CURRENCY },
          tax_mode: "internal",
          product: { name: `Lumen Eye Care order ${order.orderNumber}`, tax_category: "standard" },
        },
      },
    ],
    currency_code: env.PADDLE_CURRENCY,
    collection_mode: "automatic",
    custom_data: { orderId: order.id, orderNumber: order.orderNumber },
  });

  await prisma.order.update({
    where: { id: order.id },
    data: { paddleTransactionId: transaction.id },
  });

  return transaction.id;
}

/**
 * Lets a customer pay (or retry) an unpaid card order from the confirmation
 * or tracking page. Reuses the open Paddle transaction when there is one.
 */
export async function startOrderPayment(orderNumber: string, email: string) {
  assertPaddleConfigured();

  const order = await prisma.order.findUnique({
    where: { orderNumber: orderNumber.trim().toUpperCase() },
  });

  if (!order || order.customerEmail.toLowerCase() !== email.trim().toLowerCase()) {
    throw ApiError.notFound("Order not found");
  }
  if (order.paymentMethod !== "CARD") {
    throw ApiError.badRequest("This order is paid on delivery.");
  }
  if (order.paymentStatus === "PAID") {
    throw ApiError.conflict("This order is already paid.");
  }
  if (order.status === "CANCELLED" || order.status === "REFUNDED") {
    throw ApiError.badRequest("This order was cancelled and can no longer be paid.");
  }

  if (order.paddleTransactionId) {
    const existing = await paddleRequest<PaddleTransaction>(
      "GET",
      `/transactions/${order.paddleTransactionId}`,
    );
    if (OPEN_TRANSACTION_STATUSES.has(existing.status)) {
      return { transactionId: existing.id, customerEmail: order.customerEmail };
    }
    if (existing.status === "paid" || existing.status === "completed") {
      // The webhook has not arrived (or was missed): record the payment now.
      await markOrderPaid(existing);
      throw ApiError.conflict("This order is already paid.");
    }
  }

  const transactionId = await createPaddleTransaction(order);
  return { transactionId, customerEmail: order.customerEmail };
}

/**
 * Called when a customer closes the Paddle form without paying: removes the
 * unpaid order and puts its stock back so they can start again cleanly.
 * If Paddle says the payment actually went through, the order is kept.
 */
export async function releaseUnpaidOrder(orderNumber: string, email: string) {
  const order = await prisma.order.findUnique({
    where: { orderNumber: orderNumber.trim().toUpperCase() },
  });

  if (!order || order.customerEmail.toLowerCase() !== email.trim().toLowerCase()) {
    throw ApiError.notFound("Order not found");
  }
  if (order.paymentMethod !== "CARD") {
    throw ApiError.badRequest("Only unpaid card orders can be released.");
  }
  if (order.paymentStatus === "PAID") {
    throw ApiError.conflict("This order is already paid.");
  }
  if (order.status !== "PENDING") {
    throw ApiError.conflict("This order can no longer be released.");
  }

  if (order.paddleTransactionId) {
    const existing = await paddleRequest<PaddleTransaction>(
      "GET",
      `/transactions/${order.paddleTransactionId}`,
    );
    if (existing.status === "paid" || existing.status === "completed") {
      await markOrderPaid(existing);
      throw ApiError.conflict("This order is already paid.");
    }
  }

  // Imported lazily: order.service already depends on this module.
  const { discardUnpaidOrder } = await import("../orders/order.service.js");
  await discardUnpaidOrder(order.id);
  return { released: true };
}

/* ------------------------------------------------------------------ */
/* Webhooks                                                            */
/* ------------------------------------------------------------------ */

/**
 * Verifies the `Paddle-Signature` header (`ts=…;h1=…`): an HMAC-SHA256 of
 * `${ts}:${rawBody}` keyed with the notification destination's secret.
 */
export function verifyPaddleSignature(rawBody: string, header: string | undefined) {
  if (!env.PADDLE_WEBHOOK_SECRET) {
    throw new ApiError(503, "Paddle webhooks are not configured.");
  }
  if (!header) throw ApiError.unauthorized("Missing Paddle-Signature header");

  const parts = header.split(";").map((part) => part.trim().split("="));
  const timestamp = parts.find(([key]) => key === "ts")?.[1];
  const signatures = parts.filter(([key]) => key === "h1").map(([, value]) => value ?? "");

  if (!timestamp || signatures.length === 0) {
    throw ApiError.unauthorized("Malformed Paddle-Signature header");
  }

  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > WEBHOOK_TOLERANCE_SECONDS) {
    throw ApiError.unauthorized("Paddle webhook timestamp is too old");
  }

  const expected = crypto
    .createHmac("sha256", "ntfset_01m950z41gbsmpnq56shgdwfec")
    .update(`${timestamp}:${rawBody}`)
    .digest("hex");
  const expectedBuffer = Buffer.from(expected, "hex");

  const valid = signatures.some((signature) => {
    const received = Buffer.from(signature, "hex");
    return received.length === expectedBuffer.length && crypto.timingSafeEqual(received, expectedBuffer);
  });

  if (!valid) throw ApiError.unauthorized("Invalid Paddle signature");
}

async function findOrderForTransaction(transaction: PaddleTransaction) {
  const orderId = transaction.custom_data?.orderId;
  if (typeof orderId === "string") {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (order) return order;
  }
  return prisma.order.findUnique({ where: { paddleTransactionId: transaction.id } });
}

async function markOrderPaid(transaction: PaddleTransaction) {
  const order = await findOrderForTransaction(transaction);
  if (!order) {
    console.warn(`[paddle] No order found for transaction ${transaction.id}`);
    return;
  }
  if (order.paymentStatus === "PAID") return; // Webhooks can arrive more than once.

  // Guard against paying less than the order total (same currency only).
  const paid = transaction.details?.totals?.grand_total;
  if (paid && transaction.currency_code === env.PADDLE_CURRENCY && Number(paid) < Number(toMinorUnits(order.total))) {
    await prisma.orderStatusHistory.create({
      data: {
        orderId: order.id,
        status: order.status,
        note: `Paddle payment ${transaction.id} was less than the order total — check it in Paddle`,
      },
    });
    return;
  }

  const confirm = order.status === "PENDING";
  await prisma.$transaction([
    prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: "PAID",
        paidAt: new Date(),
        paddleTransactionId: transaction.id,
        ...(confirm ? { status: "CONFIRMED" } : {}),
      },
    }),
    prisma.orderStatusHistory.create({
      data: {
        orderId: order.id,
        status: confirm ? "CONFIRMED" : order.status,
        note: "Card payment received",
      },
    }),
  ]);
}

async function markOrderPaymentFailed(transaction: PaddleTransaction) {
  const order = await findOrderForTransaction(transaction);
  if (!order || order.paymentStatus === "PAID" || order.paymentStatus === "FAILED") return;

  await prisma.$transaction([
    prisma.order.update({ where: { id: order.id }, data: { paymentStatus: "FAILED" } }),
    prisma.orderStatusHistory.create({
      data: {
        orderId: order.id,
        status: order.status,
        note: "Card payment failed — you can try again from this page",
      },
    }),
  ]);
}

export async function handlePaddleWebhook(rawBody: string, signature: string | undefined) {
  verifyPaddleSignature(rawBody, signature);

  let event: PaddleWebhookEvent;
  try {
    event = JSON.parse(rawBody) as PaddleWebhookEvent;
  } catch {
    throw ApiError.badRequest("Invalid webhook payload");
  }

  switch (event.event_type) {
    case "transaction.paid":
    case "transaction.completed":
      await markOrderPaid(event.data);
      break;
    case "transaction.payment_failed":
      await markOrderPaymentFailed(event.data);
      break;
    default:
      // Other events are acknowledged so Paddle stops retrying them.
      break;
  }

  return { received: true, eventType: event.event_type };
}
