import { Router } from "express";
import { authLimiter } from "../../middlewares/rateLimit.js";
import { authenticate } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import * as authController from "./auth.controller.js";
import {
  changePasswordSchema,
  loginSchema,
  updateProfileSchema,
} from "./auth.validation.js";

const router = Router();

// There is no public sign-up: the only account is the owner's (created by the seed).
router.post("/login", authLimiter, validate(loginSchema), authController.login);
router.post("/logout", authController.logout);

router.get("/me", authenticate, authController.me);
router.patch("/me", authenticate, validate(updateProfileSchema), authController.updateProfile);
router.patch(
  "/me/password",
  authenticate,
  validate(changePasswordSchema),
  authController.changePassword,
);

export default router;
