import type { Request, Response } from "express";
import { clearAuthCookie, setAuthCookie } from "../../utils/cookies.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendCreated, sendNoContent, sendSuccess } from "../../utils/response.js";
import * as authService from "./auth.service.js";
import type {
  ChangePasswordBody,
  LoginBody,
  RegisterBody,
  UpdateProfileBody,
} from "./auth.validation.js";

export const register = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as RegisterBody;
  const { user, token } = await authService.register(body);
  setAuthCookie(res, token);
  return sendCreated(res, user);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as LoginBody;
  const { user, token } = await authService.login(body);
  setAuthCookie(res, token);
  return sendSuccess(res, user);
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  clearAuthCookie(res);
  return sendNoContent(res);
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.getMe(req.user!.id);
  return sendSuccess(res, user);
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as UpdateProfileBody;
  const user = await authService.updateProfile(req.user!.id, body);
  return sendSuccess(res, user);
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as ChangePasswordBody;
  const result = await authService.changePassword(req.user!.id, body);
  return sendSuccess(res, result);
});
