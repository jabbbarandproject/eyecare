import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as productController from "./product.controller.js";
import { productQuerySchema } from "./product.validation.js";

const router = Router();

router.get("/", validate(productQuerySchema, "query"), productController.listPublic);
router.get("/:identifier", productController.getOne);

export default router;
