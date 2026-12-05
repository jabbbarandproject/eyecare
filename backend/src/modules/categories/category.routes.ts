import { Router } from "express";
import * as categoryController from "./category.controller.js";

const router = Router();

router.get("/", categoryController.listPublic);
router.get("/:identifier", categoryController.getOne);

export default router;
