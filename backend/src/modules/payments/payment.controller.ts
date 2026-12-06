import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { getParam } from "../../utils/params.js";
import { sendSuccess } from "../../utils/response.js";
import * as paymentService from "./payment.service.js";
import type { StartPaymentBody } from "./payment.validation.js";

export const config = asyncHandler(async (_req: Request, res: Response) => {
  return sendSuccess(res, paymentService.getPaymentConfig());
});

export const startOrderPayment = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as StartPaymentBody;
  const payment = await paymentService.startOrderPayment(getParam(req, "orderNumber"), body.email);
  return sendSuccess(res, payment);
});

export const releaseOrder = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as StartPaymentBody;
  const result = await paymentService.releaseUnpaidOrder(getParam(req, "orderNumber"), body.email);
  return sendSuccess(res, result);
});

/** Paddle webhook: mounted with express.raw so the signature can be checked on the exact bytes. */
export const paddleWebhook = asyncHandler(async (req: Request, res: Response) => {
  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : "";
  const result = await paymentService.handlePaddleWebhook(rawBody, req.get("paddle-signature"));
  return res.status(200).json({ success: true, data: result });
});
