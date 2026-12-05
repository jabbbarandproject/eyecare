import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../utils/ApiError.js";
import { buildPaginationMeta, getPagination } from "../../utils/pagination.js";
import type {
  AdminMessageQuery,
  CreateContactMessageBody,
  UpdateMessageStatusBody,
} from "./contact.validation.js";

export function createMessage(input: CreateContactMessageBody) {
  return prisma.contactMessage.create({
    data: {
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      subject: input.subject?.trim() || null,
      message: input.message.trim(),
      status: "NEW",
    },
  });
}

export async function listMessages(query: AdminMessageQuery) {
  const { page, limit, skip, take } = getPagination(query);
  const where: Prisma.ContactMessageWhereInput = {};

  if (query.status) where.status = query.status;
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: "insensitive" } },
      { email: { contains: query.search, mode: "insensitive" } },
      { subject: { contains: query.search, mode: "insensitive" } },
      { message: { contains: query.search, mode: "insensitive" } },
    ];
  }

  const [items, total] = await prisma.$transaction([
    prisma.contactMessage.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
    }),
    prisma.contactMessage.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getMessage(id: string) {
  const message = await prisma.contactMessage.findUnique({ where: { id } });
  if (!message) throw ApiError.notFound("Message not found");
  return message;
}

export async function updateMessageStatus(
  id: string,
  input: UpdateMessageStatusBody,
) {
  await getMessage(id);
  return prisma.contactMessage.update({
    where: { id },
    data: { status: input.status },
  });
}

export async function deleteMessage(id: string) {
  await getMessage(id);
  await prisma.contactMessage.delete({ where: { id } });
  return { message: "Message deleted successfully" };
}
