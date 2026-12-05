import { Router } from "express";
import type { RequestHandler } from "express";
import multer from "multer";
import { validate } from "../../middlewares/validate.js";
import { ApiError } from "../../utils/ApiError.js";
import * as uploadController from "./upload.controller.js";
import * as uploadService from "./upload.service.js";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  deleteImageSchema,
} from "./upload.validation.js";

const allowedTypes = new Set<string>(ALLOWED_IMAGE_TYPES);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 5 },
  fileFilter(_req, file, callback) {
    if (!allowedTypes.has(file.mimetype)) {
      callback(ApiError.badRequest("Only JPEG, PNG, WebP, AVIF or GIF images are allowed"));
      return;
    }
    callback(null, true);
  },
});

/** Runs multer and turns its errors into readable ApiErrors. */
const singleImage: RequestHandler = (req, res, next) => {
  upload.single("file")(req, res, (error: unknown) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return next(new ApiError(413, "Image must be 5 MB or smaller"));
      }
      if (error.code === "LIMIT_UNEXPECTED_FILE" || error.code === "LIMIT_FILE_COUNT") {
        return next(ApiError.badRequest('Send exactly one image in the "file" field'));
      }
      return next(ApiError.badRequest(error.message));
    }
    return next(error);
  });
};

const requireCloudinary: RequestHandler = (_req, _res, next) => {
  uploadService.assertCloudinaryConfigured();
  next();
};

const router = Router();

router.post("/image", requireCloudinary, singleImage, uploadController.uploadImage);
router.delete(
  "/image",
  requireCloudinary,
  validate(deleteImageSchema),
  uploadController.deleteImage,
);

export default router;
