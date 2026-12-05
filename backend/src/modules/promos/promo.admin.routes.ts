import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as promoController from "./promo.controller.js";
import {
  createPromoSchema,
  updatePromoSchema,
} from "./promo.validation.js";

const router = Router();

router.get("/", promoController.listAdmin);
router.get("/:id", promoController.getOneAdmin);
router.post("/", validate(createPromoSchema), promoController.create);
router.patch("/:id", validate(updatePromoSchema), promoController.update);
router.delete("/:id", promoController.remove);

export default router;
