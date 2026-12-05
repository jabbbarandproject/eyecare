import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../utils/ApiError.js";
import { generateAppointmentReference } from "../../utils/ids.js";
import { buildPaginationMeta, getPagination } from "../../utils/pagination.js";
import type {
  AdminAppointmentQuery,
  CreateAppointmentBody,
  UpdateAppointmentStatusBody,
} from "./appointment.validation.js";

const appointmentInclude = {
  service: { select: { id: true, name: true, slug: true, duration: true, priceFrom: true } },
  doctor: { select: { id: true, name: true, title: true } },
} as const;

const allowedTransitions: Record<string, string[]> = {
  REQUESTED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "CANCELLED", "NO_SHOW"],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

export async function createAppointment(input: CreateAppointmentBody) {
  const service = await prisma.service.findUnique({
    where: { id: input.serviceId },
  });

  if (!service || !service.isActive) {
    throw ApiError.badRequest("Selected service is not available");
  }

  if (input.doctorId) {
    const doctor = await prisma.doctor.findUnique({ where: { id: input.doctorId } });
    if (!doctor || !doctor.isActive || !doctor.isBookable) {
      throw ApiError.badRequest("Selected doctor is not available for booking");
    }
  }

  const date = new Date(`${input.date}T00:00:00.000Z`);

  return prisma.appointment.create({
    data: {
      reference: generateAppointmentReference(),
      serviceId: input.serviceId,
      doctorId: input.doctorId || null,
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      date,
      time: input.time,
      reason: input.reason?.trim() || null,
      notes: input.notes?.trim() || null,
      status: "REQUESTED",
    },
    include: appointmentInclude,
  });
}

export async function trackAppointment(reference: string, email: string) {
  const appointment = await prisma.appointment.findUnique({
    where: { reference: reference.trim().toUpperCase() },
    include: appointmentInclude,
  });

  if (
    !appointment ||
    appointment.email.toLowerCase() !== email.trim().toLowerCase()
  ) {
    throw ApiError.notFound("Appointment not found");
  }

  // `notes` also collects the clinic's internal status-change notes: never public.
  const { notes: _internalNotes, ...publicAppointment } = appointment;
  return publicAppointment;
}

export async function listAdminAppointments(query: AdminAppointmentQuery) {
  const { page, limit, skip, take } = getPagination(query);
  const where: Prisma.AppointmentWhereInput = {};

  if (query.status) where.status = query.status;

  if (query.search) {
    where.OR = [
      { reference: { contains: query.search, mode: "insensitive" } },
      { fullName: { contains: query.search, mode: "insensitive" } },
      { email: { contains: query.search, mode: "insensitive" } },
      { phone: { contains: query.search, mode: "insensitive" } },
    ];
  }

  if (query.from || query.to) {
    where.date = {
      ...(query.from ? { gte: new Date(query.from) } : {}),
      ...(query.to ? { lte: new Date(query.to) } : {}),
    };
  }

  const [items, total] = await Promise.all([
    prisma.appointment.findMany({
      where,
      orderBy: [{ date: "asc" }, { time: "asc" }],
      skip,
      take,
      include: appointmentInclude,
    }),
    prisma.appointment.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getAdminAppointment(id: string) {
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: appointmentInclude,
  });

  if (!appointment) throw ApiError.notFound("Appointment not found");
  return appointment;
}

export async function updateAppointmentStatus(
  id: string,
  input: UpdateAppointmentStatusBody,
) {
  const appointment = await prisma.appointment.findUnique({ where: { id } });
  if (!appointment) throw ApiError.notFound("Appointment not found");
  if (appointment.status === input.status) return getAdminAppointment(id);

  const allowed = allowedTransitions[appointment.status] ?? [];
  if (!allowed.includes(input.status)) {
    throw ApiError.badRequest(
      `Cannot move an appointment from ${appointment.status} to ${input.status}`,
    );
  }

  await prisma.appointment.update({
    where: { id },
    data: {
      status: input.status,
      notes: input.note
        ? [appointment.notes, input.note].filter(Boolean).join("\n")
        : appointment.notes,
    },
  });

  return getAdminAppointment(id);
}
