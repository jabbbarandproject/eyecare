import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as orderController from "./order.controller.js";
import {
  createOrderSchema,
  trackOrderQuerySchema,
} from "./order.validation.js";

const router = Router();

// Guest checkout: no account needed. Customers track orders by number + email.
router.post("/", validate(createOrderSchema), orderController.create);
router.get(
  "/track/:orderNumber",
  validate(trackOrderQuerySchema, "query"),
  orderController.track,
);

export default router;
