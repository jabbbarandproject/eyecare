import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as settingController from "./setting.controller.js";
import { updateSettingsSchema } from "./setting.validation.js";

const router = Router();

router.get("/", settingController.getAll);
router.put("/", validate(updateSettingsSchema), settingController.update);

export default router;
