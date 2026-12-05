import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as doctorController from "./doctor.controller.js";
import {
  createDoctorSchema,
  updateDoctorSchema,
} from "./doctor.validation.js";

const router = Router();

router.get("/", doctorController.listAdmin);
router.get("/:id", doctorController.getOneAdmin);
router.post("/", validate(createDoctorSchema), doctorController.create);
router.patch("/:id", validate(updateDoctorSchema), doctorController.update);
router.delete("/:id", doctorController.remove);

export default router;
