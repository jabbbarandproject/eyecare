import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as contactController from "./contact.controller.js";
import {
  adminMessageQuerySchema,
  updateMessageStatusSchema,
} from "./contact.validation.js";

const router = Router();

router.get("/", validate(adminMessageQuerySchema, "query"), contactController.listAdmin);
router.get("/:id", contactController.getOneAdmin);
router.patch(
  "/:id/status",
  validate(updateMessageStatusSchema),
  contactController.updateStatus,
);
router.delete("/:id", contactController.remove);

export default router;
