import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as promoController from "./promo.controller.js";
import { validatePromoSchema } from "./promo.validation.js";

const router = Router();

router.post("/validate", validate(validatePromoSchema), promoController.validate);

export default router;
