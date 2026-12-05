import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { getParam } from "../../utils/params.js";
import { sendCreated, sendSuccess } from "../../utils/response.js";
import * as promoService from "./promo.service.js";
import type {
  CreatePromoBody,
  UpdatePromoBody,
  ValidatePromoBody,
} from "./promo.validation.js";

export const validate = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as ValidatePromoBody;
  const result = await promoService.validatePromo(body);
  return sendSuccess(res, result);
});

export const listAdmin = asyncHandler(async (_req: Request, res: Response) => {
  const promos = await promoService.listAdminPromos();
  return sendSuccess(res, promos);
});

export const getOneAdmin = asyncHandler(async (req: Request, res: Response) => {
  const promo = await promoService.getAdminPromo(getParam(req, "id"));
  return sendSuccess(res, promo);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as CreatePromoBody;
  const promo = await promoService.createPromo(body);
  return sendCreated(res, promo);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as UpdatePromoBody;
  const promo = await promoService.updatePromo(getParam(req, "id"), body);
  return sendSuccess(res, promo);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const result = await promoService.deletePromo(getParam(req, "id"));
  return sendSuccess(res, result);
});
