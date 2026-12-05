import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as contactController from "./contact.controller.js";
import { createContactMessageSchema } from "./contact.validation.js";

const router = Router();

router.post("/", validate(createContactMessageSchema), contactController.create);

export default router;
