import { randomBytes } from "node:crypto";

const randomPart = (bytes = 2): string =>
  randomBytes(bytes).toString("hex").toUpperCase();

export const generateOrderNumber = (): string =>
  `LUM-${Date.now().toString(36).toUpperCase().slice(-5)}${randomPart(2)}`;

export const generateAppointmentReference = (): string =>
  `APT-${Date.now().toString(36).toUpperCase().slice(-4)}${randomPart(2)}`;

export const generateSku = (prefix = "SKU"): string =>
  `${prefix}-${Date.now().toString(36).toUpperCase()}${randomPart(2)}`;
