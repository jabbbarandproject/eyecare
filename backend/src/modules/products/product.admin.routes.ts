import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as productController from "./product.controller.js";
import {
  adminProductQuerySchema,
  createProductSchema,
  updateProductSchema,
} from "./product.validation.js";

const router = Router();

router.get("/", validate(adminProductQuerySchema, "query"), productController.listAdmin);
router.get("/:id", productController.getOneAdmin);
router.post("/", validate(createProductSchema), productController.create);
router.patch("/:id", validate(updateProductSchema), productController.update);
router.delete("/:id", productController.remove);

export default router;
