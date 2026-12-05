import type { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendCreated, sendNoContent } from "../../utils/response.js";
import * as uploadService from "./upload.service.js";
import { uploadImageBodySchema } from "./upload.validation.js";
import type { DeleteImageBody } from "./upload.validation.js";

export const uploadImage = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) throw ApiError.badRequest("An image file is required");

  const parsed = uploadImageBodySchema.safeParse({ ...(req.body ?? {}) });
  if (!parsed.success) {
    throw ApiError.badRequest(
      parsed.error.issues[0]?.message ?? "Folder must be either products or categories",
    );
  }

  const image = await uploadService.uploadImage(req.file.buffer, parsed.data.folder);
  return sendCreated(res, image);
});

export const deleteImage = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as DeleteImageBody;
  await uploadService.deleteImage(body.publicId);
  return sendNoContent(res);
});
