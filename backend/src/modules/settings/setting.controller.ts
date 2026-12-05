import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendSuccess } from "../../utils/response.js";
import * as settingService from "./setting.service.js";
import type { UpdateSettingsBody } from "./setting.validation.js";

export const getPublic = asyncHandler(async (_req: Request, res: Response) => {
  const settings = await settingService.getPublicSettings();
  return sendSuccess(res, settings);
});

export const getAll = asyncHandler(async (_req: Request, res: Response) => {
  const settings = await settingService.getAllSettings();
  return sendSuccess(res, settings);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as UpdateSettingsBody;
  const settings = await settingService.upsertSettings(body.settings);
  return sendSuccess(res, settings);
});
