import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as serviceController from "./service.controller.js";
import {
  createServiceSchema,
  updateServiceSchema,
} from "./service.validation.js";

const router = Router();

router.get("/", serviceController.listAdmin);
router.get("/:id", serviceController.getOneAdmin);
router.post("/", validate(createServiceSchema), serviceController.create);
router.patch("/:id", validate(updateServiceSchema), serviceController.update);
router.delete("/:id", serviceController.remove);

export default router;
