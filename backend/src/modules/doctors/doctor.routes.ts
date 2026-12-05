import { Router } from "express";
import * as doctorController from "./doctor.controller.js";

const router = Router();

router.get("/", doctorController.listPublic);
router.get("/:identifier", doctorController.getOne);

export default router;
