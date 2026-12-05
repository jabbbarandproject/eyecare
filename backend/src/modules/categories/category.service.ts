import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../utils/ApiError.js";
import { createUniqueSlug } from "../../utils/slug.js";
import type {
  CreateCategoryBody,
  UpdateCategoryBody,
} from "./category.validation.js";

const withProductCount = {
  _count: { select: { products: true } },
} as const;

export function listPublicCategories() {
  return prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: withProductCount,
  });
}

export function listAdminCategories() {
  return prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: withProductCount,
  });
}

export async function getCategory(identifier: string, admin = false) {
  const category = await prisma.category.findFirst({
    where: {
      OR: [{ id: identifier }, { slug: identifier }],
      ...(admin ? {} : { isActive: true }),
    },
    include: withProductCount,
  });

  if (!category) throw ApiError.notFound("Category not found");
  return category;
}

export async function createCategory(input: CreateCategoryBody) {
  const slug = await createUniqueSlug(
    input.slug || input.name,
    async (candidate) =>
      (await prisma.category.count({ where: { slug: candidate } })) > 0,
    "category",
  );

  return prisma.category.create({
    data: {
      name: input.name.trim(),
      slug,
      description: input.description?.trim() || null,
      imageUrl: input.imageUrl?.trim() || null,
      sortOrder: input.sortOrder ?? 0,
      isActive: input.isActive ?? true,
    },
    include: withProductCount,
  });
}

export async function updateCategory(id: string, input: UpdateCategoryBody) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound("Category not found");

  let slug = input.slug?.trim();
  if (slug && slug !== existing.slug) {
    slug = await createUniqueSlug(
      slug,
      async (candidate) =>
        (await prisma.category.count({
          where: { slug: candidate, id: { not: id } },
        })) > 0,
      "category",
    );
  }

  return prisma.category.update({
    where: { id },
    data: {
      name: input.name?.trim(),
      slug,
      description:
        input.description === undefined ? undefined : input.description.trim() || null,
      imageUrl: input.imageUrl === undefined ? undefined : input.imageUrl.trim() || null,
      sortOrder: input.sortOrder,
      isActive: input.isActive,
    },
    include: withProductCount,
  });
}

export async function deleteCategory(id: string) {
  const category = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });

  if (!category) throw ApiError.notFound("Category not found");

  if (category._count.products > 0) {
    throw ApiError.conflict(
      "This category still has products. Move or delete them first, or deactivate the category.",
    );
  }

  await prisma.category.delete({ where: { id } });
  return { message: "Category deleted successfully" };
}
