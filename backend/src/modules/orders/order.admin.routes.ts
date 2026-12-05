import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as orderController from "./order.controller.js";
import {
  adminOrderQuerySchema,
  updateOrderStatusSchema,
  updatePaymentStatusSchema,
} from "./order.validation.js";

const router = Router();

router.get("/", validate(adminOrderQuerySchema, "query"), orderController.listAdmin);
router.get("/:id", orderController.getOneAdmin);
router.patch(
  "/:id/status",
  validate(updateOrderStatusSchema),
  orderController.updateStatus,
);
router.patch(
  "/:id/payment",
  validate(updatePaymentStatusSchema),
  orderController.updatePayment,
);

export default router;
