import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as categoryController from "./category.controller.js";
import {
  createCategorySchema,
  updateCategorySchema,
} from "./category.validation.js";

const router = Router();

router.get("/", categoryController.listAdmin);
router.get("/:id", categoryController.getOneAdmin);
router.post("/", validate(createCategorySchema), categoryController.create);
router.patch("/:id", validate(updateCategorySchema), categoryController.update);
router.delete("/:id", categoryController.remove);

export default router;
