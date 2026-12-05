import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendSuccess } from "../../utils/response.js";
import * as dashboardService from "./dashboard.service.js";

export const stats = asyncHandler(async (_req: Request, res: Response) => {
  const data = await dashboardService.getDashboardStats();
  return sendSuccess(res, data);
});
