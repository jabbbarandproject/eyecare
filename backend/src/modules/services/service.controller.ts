import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { getParam } from "../../utils/params.js";
import { sendCreated, sendSuccess } from "../../utils/response.js";
import * as serviceService from "./service.service.js";
import type {
  CreateServiceBody,
  UpdateServiceBody,
} from "./service.validation.js";

export const listPublic = asyncHandler(async (_req: Request, res: Response) => {
  const services = await serviceService.listPublicServices();
  return sendSuccess(res, services);
});

export const listAdmin = asyncHandler(async (_req: Request, res: Response) => {
  const services = await serviceService.listAdminServices();
  return sendSuccess(res, services);
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const service = await serviceService.getService(getParam(req, "identifier"));
  return sendSuccess(res, service);
});

export const getOneAdmin = asyncHandler(async (req: Request, res: Response) => {
  const service = await serviceService.getService(getParam(req, "id"), true);
  return sendSuccess(res, service);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as CreateServiceBody;
  const service = await serviceService.createService(body);
  return sendCreated(res, service);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as UpdateServiceBody;
  const service = await serviceService.updateService(getParam(req, "id"), body);
  return sendSuccess(res, service);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const result = await serviceService.deleteService(getParam(req, "id"));
  return sendSuccess(res, result);
});
