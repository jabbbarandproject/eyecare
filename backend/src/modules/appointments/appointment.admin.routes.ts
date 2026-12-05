import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as appointmentController from "./appointment.controller.js";
import {
  adminAppointmentQuerySchema,
  updateAppointmentStatusSchema,
} from "./appointment.validation.js";

const router = Router();

router.get(
  "/",
  validate(adminAppointmentQuerySchema, "query"),
  appointmentController.listAdmin,
);
router.get("/:id", appointmentController.getOneAdmin);
router.patch(
  "/:id/status",
  validate(updateAppointmentStatusSchema),
  appointmentController.updateStatus,
);

export default router;
