import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { getParam } from "../../utils/params.js";
import { sendCreated, sendSuccess } from "../../utils/response.js";
import * as contactService from "./contact.service.js";
import type {
  AdminMessageQuery,
  CreateContactMessageBody,
  UpdateMessageStatusBody,
} from "./contact.validation.js";

export const create = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as CreateContactMessageBody;
  const message = await contactService.createMessage(body);
  return sendCreated(res, message);
});

export const listAdmin = asyncHandler(async (req: Request, res: Response) => {
  const query = (req.validated?.query ?? req.query) as AdminMessageQuery;
  const { items, meta } = await contactService.listMessages(query);
  return sendSuccess(res, items, meta);
});

export const getOneAdmin = asyncHandler(async (req: Request, res: Response) => {
  const message = await contactService.getMessage(getParam(req, "id"));
  return sendSuccess(res, message);
});

export const updateStatus = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as UpdateMessageStatusBody;
  const message = await contactService.updateMessageStatus(getParam(req, "id"), body);
  return sendSuccess(res, message);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const result = await contactService.deleteMessage(getParam(req, "id"));
  return sendSuccess(res, result);
});
