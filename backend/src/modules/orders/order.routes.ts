import { Router } from "express";
import { authenticate, optionalAuth } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import * as orderController from "./order.controller.js";
import {
  createOrderSchema,
  myOrdersQuerySchema,
  trackOrderQuerySchema,
} from "./order.validation.js";

const router = Router();

router.post("/", optionalAuth, validate(createOrderSchema), orderController.create);
router.get(
  "/my",
  authenticate,
  validate(myOrdersQuerySchema, "query"),
  orderController.listMine,
);
router.get(
  "/track/:orderNumber",
  validate(trackOrderQuerySchema, "query"),
  orderController.track,
);

export default router;
