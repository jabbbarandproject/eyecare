import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { getParam } from "../../utils/params.js";
import { sendCreated, sendNoContent, sendSuccess } from "../../utils/response.js";
import * as categoryService from "./category.service.js";
import type {
  CreateCategoryBody,
  UpdateCategoryBody,
} from "./category.validation.js";

export const listPublic = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await categoryService.listPublicCategories();
  return sendSuccess(res, categories);
});

export const listAdmin = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await categoryService.listAdminCategories();
  return sendSuccess(res, categories);
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const category = await categoryService.getCategory(getParam(req, "identifier"));
  return sendSuccess(res, category);
});

export const getOneAdmin = asyncHandler(async (req: Request, res: Response) => {
  const category = await categoryService.getCategory(getParam(req, "id"), true);
  return sendSuccess(res, category);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as CreateCategoryBody;
  const category = await categoryService.createCategory(body);
  return sendCreated(res, category);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as UpdateCategoryBody;
  const category = await categoryService.updateCategory(getParam(req, "id"), body);
  return sendSuccess(res, category);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const result = await categoryService.deleteCategory(getParam(req, "id"));
  return sendSuccess(res, result);
});
