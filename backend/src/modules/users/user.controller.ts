import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { getParam } from "../../utils/params.js";
import { sendSuccess } from "../../utils/response.js";
import * as userService from "./user.service.js";
import type { AdminUserQuery, UpdateUserBody } from "./user.validation.js";

export const list = asyncHandler(async (req: Request, res: Response) => {
  const query = (req.validated?.query ?? req.query) as AdminUserQuery;
  const { items, meta } = await userService.listUsers(query);
  return sendSuccess(res, items, meta);
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.getUser(getParam(req, "id"));
  return sendSuccess(res, user);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as UpdateUserBody;
  const user = await userService.updateUser(getParam(req, "id"), body, req.user!.id);
  return sendSuccess(res, user);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const result = await userService.deactivateUser(getParam(req, "id"), req.user!.id);
  return sendSuccess(res, result);
});
