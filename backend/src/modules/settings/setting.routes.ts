import { Router } from "express";
import * as settingController from "./setting.controller.js";

const router = Router();

router.get("/public", settingController.getPublic);

export default router;
