import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { getParam } from "../../utils/params.js";
import { sendCreated, sendSuccess } from "../../utils/response.js";
import * as orderService from "./order.service.js";
import type {
  AdminOrderQuery,
  CreateOrderBody,
  MyOrdersQuery,
  UpdateOrderStatusBody,
  UpdatePaymentStatusBody,
} from "./order.validation.js";

export const create = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as CreateOrderBody;
  const order = await orderService.createOrder(body, req.user?.id);
  return sendCreated(res, order);
});

export const listMine = asyncHandler(async (req: Request, res: Response) => {
  const query = (req.validated?.query ?? req.query) as MyOrdersQuery;
  const { items, meta } = await orderService.listMyOrders(req.user!.id, query);
  return sendSuccess(res, items, meta);
});

export const track = asyncHandler(async (req: Request, res: Response) => {
  const query = (req.validated?.query ?? req.query) as { email: string };
  const order = await orderService.trackOrder(getParam(req, "orderNumber"), query.email);
  return sendSuccess(res, order);
});

export const listAdmin = asyncHandler(async (req: Request, res: Response) => {
  const query = (req.validated?.query ?? req.query) as AdminOrderQuery;
  const { items, meta } = await orderService.listAdminOrders(query);
  return sendSuccess(res, items, meta);
});

export const getOneAdmin = asyncHandler(async (req: Request, res: Response) => {
  const order = await orderService.getOrderAdmin(getParam(req, "id"));
  return sendSuccess(res, order);
});

export const updateStatus = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as UpdateOrderStatusBody;
  const order = await orderService.updateOrderStatus(
    getParam(req, "id"),
    body,
    req.user!.id,
  );
  return sendSuccess(res, order);
});

export const updatePayment = asyncHandler(async (req: Request, res: Response) => {
  const body = req.validated?.body as UpdatePaymentStatusBody;
  const order = await orderService.updatePaymentStatus(
    getParam(req, "id"),
    body,
    req.user!.id,
  );
  return sendSuccess(res, order);
});
