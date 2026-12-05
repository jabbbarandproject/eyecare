import { Router } from "express";
import { optionalAuth } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import * as appointmentController from "./appointment.controller.js";
import {
  createAppointmentSchema,
  trackAppointmentQuerySchema,
} from "./appointment.validation.js";

const router = Router();

router.post(
  "/",
  optionalAuth,
  validate(createAppointmentSchema),
  appointmentController.create,
);
router.get(
  "/track/:reference",
  validate(trackAppointmentQuerySchema, "query"),
  appointmentController.track,
);

export default router;
