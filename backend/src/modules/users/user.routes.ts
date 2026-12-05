import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as userController from "./user.controller.js";
import { adminUserQuerySchema, updateUserSchema } from "./user.validation.js";

const router = Router();

router.get("/", validate(adminUserQuerySchema, "query"), userController.list);
router.get("/:id", userController.getOne);
router.patch("/:id", validate(updateUserSchema), userController.update);
router.delete("/:id", userController.remove);

export default router;
