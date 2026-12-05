import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { getParam } from "../../utils/params.js";
import { sendCreated, sendSuccess } from "../../utils/response.js";
import * as productService from "./product.service.js";
import type {
  AdminProductQuery,
  CreateProductBody,
  ProductQuery,
  UpdateProductBody,
} from "./product.validation.js";

export const listPublic = asyncHandler(async (req: Request, res: Response) => {
  const query = (req.validated?.query ?? req.query) as ProductQuery;
  const { items, meta } = await productService.listPublicProducts(query);
  return sendSuccess(res, items, meta);
});

export const listAdmin = asyncHandler(async (req: Request, res: Response) => {
  const query = (req.validated?.query ?? req.query) as AdminProductQuery;
  const { items, meta } = await productService.listAdminProducts(query);
  return sendSuccess(res, items, meta);
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.getProduct(getParam(req, "identifier"));
  return sendSuccess(res, product);
});

export const getOneAdmin = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.getProduct(getParam(req, "id"), true);
  return sendSuccess(res, product);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as CreateProductBody;
  const product = await productService.createProduct(body);
  return sendCreated(res, product);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as UpdateProductBody;
  const product = await productService.updateProduct(getParam(req, "id"), body);
  return sendSuccess(res, product);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const result = await productService.deleteProduct(getParam(req, "id"));
  return sendSuccess(res, result);
});
