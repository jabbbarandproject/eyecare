import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { getParam } from "../../utils/params.js";
import { sendCreated, sendSuccess } from "../../utils/response.js";
import * as doctorService from "./doctor.service.js";
import type {
  CreateDoctorBody,
  UpdateDoctorBody,
} from "./doctor.validation.js";

export const listPublic = asyncHandler(async (_req: Request, res: Response) => {
  const doctors = await doctorService.listPublicDoctors();
  return sendSuccess(res, doctors);
});

export const listAdmin = asyncHandler(async (_req: Request, res: Response) => {
  const doctors = await doctorService.listAdminDoctors();
  return sendSuccess(res, doctors);
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const doctor = await doctorService.getDoctor(getParam(req, "identifier"));
  return sendSuccess(res, doctor);
});

export const getOneAdmin = asyncHandler(async (req: Request, res: Response) => {
  const doctor = await doctorService.getDoctor(getParam(req, "id"), true);
  return sendSuccess(res, doctor);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as CreateDoctorBody;
  const doctor = await doctorService.createDoctor(body);
  return sendCreated(res, doctor);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as UpdateDoctorBody;
  const doctor = await doctorService.updateDoctor(getParam(req, "id"), body);
  return sendSuccess(res, doctor);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const result = await doctorService.deleteDoctor(getParam(req, "id"));
  return sendSuccess(res, result);
});
