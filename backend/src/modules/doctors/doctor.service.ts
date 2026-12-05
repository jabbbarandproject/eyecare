import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../utils/ApiError.js";
import { createUniqueSlug } from "../../utils/slug.js";
import { destroyImagesQuietly } from "../uploads/upload.service.js";
import type {
  CreateDoctorBody,
  UpdateDoctorBody,
} from "./doctor.validation.js";

const withAppointmentCount = {
  _count: { select: { appointments: true } },
} as const;

export function listPublicDoctors() {
  return prisma.doctor.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: withAppointmentCount,
  });
}

export function listAdminDoctors() {
  return prisma.doctor.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: withAppointmentCount,
  });
}

export async function getDoctor(identifier: string, admin = false) {
  const doctor = await prisma.doctor.findFirst({
    where: {
      OR: [{ id: identifier }, { slug: identifier }],
      ...(admin ? {} : { isActive: true }),
    },
    include: withAppointmentCount,
  });

  if (!doctor) throw ApiError.notFound("Doctor not found");
  return doctor;
}

export async function createDoctor(input: CreateDoctorBody) {
  const slug = await createUniqueSlug(
    input.slug || input.name,
    async (candidate) =>
      (await prisma.doctor.count({ where: { slug: candidate } })) > 0,
    "doctor",
  );

  return prisma.doctor.create({
    data: {
      name: input.name.trim(),
      slug,
      title: input.title.trim(),
      specialties: input.specialties.map((item) => item.trim()),
      credentials: input.credentials.trim(),
      bio: input.bio.trim(),
      photoUrl: input.photoUrl?.trim() || null,
      photoPublicId: input.photoUrl?.trim() ? input.photoPublicId?.trim() || null : null,
      isActive: input.isActive ?? true,
      isBookable: input.isBookable ?? true,
      sortOrder: input.sortOrder ?? 0,
    },
    include: withAppointmentCount,
  });
}

export async function updateDoctor(id: string, input: UpdateDoctorBody) {
  const existing = await prisma.doctor.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound("Doctor not found");

  let slug = input.slug?.trim();
  if (slug && slug !== existing.slug) {
    slug = await createUniqueSlug(
      slug,
      async (candidate) =>
        (await prisma.doctor.count({
          where: { slug: candidate, id: { not: id } },
        })) > 0,
      "doctor",
    );
  }

  const photoUrl =
    input.photoUrl === undefined ? undefined : input.photoUrl?.trim() || null;
  let photoPublicId =
    input.photoPublicId === undefined ? undefined : input.photoPublicId?.trim() || null;

  if (photoUrl === null) {
    // Clearing the photo always clears its Cloudinary id too.
    photoPublicId = null;
  } else if (photoPublicId === undefined && photoUrl !== undefined && photoUrl !== existing.photoUrl) {
    // A new URL without an id (e.g. an external link) no longer matches the old asset.
    photoPublicId = null;
  }

  const doctor = await prisma.doctor.update({
    where: { id },
    data: {
      name: input.name?.trim(),
      slug,
      title: input.title?.trim(),
      specialties: input.specialties
        ? input.specialties.map((item) => item.trim())
        : undefined,
      credentials: input.credentials?.trim(),
      bio: input.bio?.trim(),
      photoUrl,
      photoPublicId,
      isActive: input.isActive,
      isBookable: input.isBookable,
      sortOrder: input.sortOrder,
    },
    include: withAppointmentCount,
  });

  if (existing.photoPublicId && doctor.photoPublicId !== existing.photoPublicId) {
    await destroyImagesQuietly([existing.photoPublicId]);
  }

  return doctor;
}

export async function deleteDoctor(id: string) {
  const doctor = await prisma.doctor.findUnique({
    where: { id },
    include: { _count: { select: { appointments: true } } },
  });

  if (!doctor) throw ApiError.notFound("Doctor not found");

  if (doctor._count.appointments > 0) {
    await prisma.doctor.update({
      where: { id },
      data: { isActive: false, isBookable: false },
    });
    return {
      message: "Doctor has appointments and was deactivated instead of deleted",
    };
  }

  await prisma.doctor.delete({ where: { id } });
  await destroyImagesQuietly([doctor.photoPublicId]);
  return { message: "Doctor deleted successfully" };
}
