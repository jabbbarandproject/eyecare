import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../utils/ApiError.js";
import { createUniqueSlug } from "../../utils/slug.js";
import type {
  CreateServiceBody,
  UpdateServiceBody,
} from "./service.validation.js";

const withAppointmentCount = {
  _count: { select: { appointments: true } },
} as const;

export function listPublicServices() {
  return prisma.service.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: withAppointmentCount,
  });
}

export function listAdminServices() {
  return prisma.service.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: withAppointmentCount,
  });
}

export async function getService(identifier: string, admin = false) {
  const service = await prisma.service.findFirst({
    where: {
      OR: [{ id: identifier }, { slug: identifier }],
      ...(admin ? {} : { isActive: true }),
    },
    include: withAppointmentCount,
  });

  if (!service) throw ApiError.notFound("Service not found");
  return service;
}

export async function createService(input: CreateServiceBody) {
  const slug = await createUniqueSlug(
    input.slug || input.name,
    async (candidate) =>
      (await prisma.service.count({ where: { slug: candidate } })) > 0,
    "service",
  );

  return prisma.service.create({
    data: {
      name: input.name.trim(),
      slug,
      icon: input.icon?.trim() || null,
      shortBlurb: input.shortBlurb.trim(),
      description: input.description.trim(),
      duration: input.duration.trim(),
      priceFrom: input.priceFrom,
      isActive: input.isActive ?? true,
      sortOrder: input.sortOrder ?? 0,
    },
    include: withAppointmentCount,
  });
}

export async function updateService(id: string, input: UpdateServiceBody) {
  const existing = await prisma.service.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound("Service not found");

  let slug = input.slug?.trim();
  if (slug && slug !== existing.slug) {
    slug = await createUniqueSlug(
      slug,
      async (candidate) =>
        (await prisma.service.count({
          where: { slug: candidate, id: { not: id } },
        })) > 0,
      "service",
    );
  }

  return prisma.service.update({
    where: { id },
    data: {
      name: input.name?.trim(),
      slug,
      icon: input.icon === undefined ? undefined : input.icon.trim() || null,
      shortBlurb: input.shortBlurb?.trim(),
      description: input.description?.trim(),
      duration: input.duration?.trim(),
      priceFrom: input.priceFrom,
      isActive: input.isActive,
      sortOrder: input.sortOrder,
    },
    include: withAppointmentCount,
  });
}

export async function deleteService(id: string) {
  const service = await prisma.service.findUnique({
    where: { id },
    include: { _count: { select: { appointments: true } } },
  });

  if (!service) throw ApiError.notFound("Service not found");

  if (service._count.appointments > 0) {
    await prisma.service.update({ where: { id }, data: { isActive: false } });
    return {
      message: "Service has appointments and was deactivated instead of deleted",
    };
  }

  await prisma.service.delete({ where: { id } });
  return { message: "Service deleted successfully" };
}
