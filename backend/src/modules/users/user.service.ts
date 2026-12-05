import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../utils/ApiError.js";
import { buildPaginationMeta, getPagination } from "../../utils/pagination.js";
import type { AdminUserQuery, UpdateUserBody } from "./user.validation.js";

const userSelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  avatarUrl: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { orders: true, appointments: true } },
} as const;

export async function listUsers(query: AdminUserQuery) {
  const { page, limit, skip, take } = getPagination(query);
  const where: Prisma.UserWhereInput = {};

  if (query.role) where.role = query.role;
  if (query.isActive) where.isActive = query.isActive === "true";

  if (query.search) {
    where.OR = [
      { firstName: { contains: query.search, mode: "insensitive" } },
      { lastName: { contains: query.search, mode: "insensitive" } },
      { email: { contains: query.search, mode: "insensitive" } },
      { phone: { contains: query.search, mode: "insensitive" } },
    ];
  }

  const [items, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      select: userSelect,
    }),
    prisma.user.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getUser(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      ...userSelect,
      addresses: true,
      orders: {
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          paymentStatus: true,
          total: true,
          createdAt: true,
        },
      },
    },
  });

  if (!user) throw ApiError.notFound("User not found");
  return user;
}

export async function updateUser(
  id: string,
  input: UpdateUserBody,
  currentUserId: string,
) {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound("User not found");

  if (id === currentUserId && input.isActive === false) {
    throw ApiError.badRequest("You cannot deactivate your own account");
  }

  if (id === currentUserId && input.role && input.role !== "ADMIN") {
    throw ApiError.badRequest("You cannot remove your own admin role");
  }

  return prisma.user.update({
    where: { id },
    data: {
      firstName: input.firstName?.trim(),
      lastName: input.lastName === undefined ? undefined : input.lastName.trim() || null,
      phone: input.phone === undefined ? undefined : input.phone.trim() || null,
      role: input.role,
      isActive: input.isActive,
    },
    select: userSelect,
  });
}

export async function deactivateUser(id: string, currentUserId: string) {
  if (id === currentUserId) {
    throw ApiError.badRequest("You cannot deactivate your own account");
  }

  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound("User not found");

  await prisma.user.update({ where: { id }, data: { isActive: false } });
  return { message: "User deactivated successfully" };
}
