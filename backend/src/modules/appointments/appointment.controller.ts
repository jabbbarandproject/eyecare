import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { getParam } from "../../utils/params.js";
import { sendCreated, sendSuccess } from "../../utils/response.js";
import * as appointmentService from "./appointment.service.js";
import type {
  AdminAppointmentQuery,
  CreateAppointmentBody,
  UpdateAppointmentStatusBody,
} from "./appointment.validation.js";

export const create = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as CreateAppointmentBody;
  const appointment = await appointmentService.createAppointment(body, req.user?.id);
  return sendCreated(res, appointment);
});

export const track = asyncHandler(async (req: Request, res: Response) => {
  const query = (req.validated?.query ?? req.query) as { email: string };
  const appointment = await appointmentService.trackAppointment(
    getParam(req, "reference"),
    query.email,
  );
  return sendSuccess(res, appointment);
});

export const listAdmin = asyncHandler(async (req: Request, res: Response) => {
  const query = (req.validated?.query ?? req.query) as AdminAppointmentQuery;
  const { items, meta } = await appointmentService.listAdminAppointments(query);
  return sendSuccess(res, items, meta);
});

export const getOneAdmin = asyncHandler(async (req: Request, res: Response) => {
  const appointment = await appointmentService.getAdminAppointment(getParam(req, "id"));
  return sendSuccess(res, appointment);
});

export const updateStatus = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as UpdateAppointmentStatusBody;
  const appointment = await appointmentService.updateAppointmentStatus(
    getParam(req, "id"),
    body,
  );
  return sendSuccess(res, appointment);
});
