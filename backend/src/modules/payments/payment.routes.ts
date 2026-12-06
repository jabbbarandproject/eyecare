import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as paymentController from "./payment.controller.js";
import { startPaymentSchema } from "./payment.validation.js";

const router = Router();

// Public: what the storefront needs to start Paddle.js (no secrets).
router.get("/config", paymentController.config);

// Guest pays (or retries paying) for an order; the email proves it is theirs.
router.post(
  "/orders/:orderNumber",
  validate(startPaymentSchema),
  paymentController.startOrderPayment,
);

// The customer closed the payment form without paying: drop the unpaid order.
router.post(
  "/orders/:orderNumber/release",
  validate(startPaymentSchema),
  paymentController.releaseOrder,
);

export default router;
