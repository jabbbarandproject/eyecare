import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../utils/ApiError.js";
import { createUniqueSlug } from "../../utils/slug.js";
import { destroyImagesQuietly } from "../uploads/upload.service.js";
import type {
  CreateCategoryBody,
  UpdateCategoryBody,
} from "./category.validation.js";

const withProductCount = {
  _count: { select: { products: true } },
} as const;

/** Storefront counts only include products shoppers can actually see. */
const withActiveProductCount = {
  _count: { select: { products: { where: { status: "ACTIVE" as const } } } },
} as const;

/** Adds a flat `productCount` next to Prisma's `_count` (kept for compatibility). */
function addProductCount<T extends { _count: { products: number } }>(category: T) {
  return { ...category, productCount: category._count.products };
}

function cleanNullable(value: string | null | undefined) {
  if (value === undefined) return undefined;
  return value?.trim() || null;
}

export async function listPublicCategories() {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: withActiveProductCount,
  });
  return categories.map(addProductCount);
}

export async function listAdminCategories() {
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: withProductCount,
  });
  return categories.map(addProductCount);
}

export async function getCategory(identifier: string, admin = false) {
  const category = await prisma.category.findFirst({
    where: {
      OR: [{ id: identifier }, { slug: identifier }],
      ...(admin ? {} : { isActive: true }),
    },
    include: admin ? withProductCount : withActiveProductCount,
  });

  if (!category) throw ApiError.notFound("Category not found");
  return addProductCount(category);
}

export async function createCategory(input: CreateCategoryBody) {
  const slug = await createUniqueSlug(
    input.slug || input.name,
    async (candidate) =>
      (await prisma.category.count({ where: { slug: candidate } })) > 0,
    "category",
  );

  const imageUrl = input.imageUrl?.trim() || null;

  const category = await prisma.category.create({
    data: {
      name: input.name.trim(),
      slug,
      description: input.description?.trim() || null,
      imageUrl,
      imagePublicId: imageUrl ? input.imagePublicId?.trim() || null : null,
      sortOrder: input.sortOrder ?? 0,
      isActive: input.isActive ?? true,
    },
    include: withProductCount,
  });
  return addProductCount(category);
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

  const imageUrl = cleanNullable(input.imageUrl);
  let imagePublicId = cleanNullable(input.imagePublicId);

  if (imageUrl === null) {
    // Clearing the image always clears its Cloudinary id too.
    imagePublicId = null;
  } else if (
    imagePublicId === undefined &&
    imageUrl !== undefined &&
    imageUrl !== existing.imageUrl
  ) {
    // A new URL without an id (e.g. an external link) no longer matches the old asset.
    imagePublicId = null;
  }

  const category = await prisma.category.update({
    where: { id },
    data: {
      name: input.name?.trim(),
      slug,
      description:
        input.description === undefined ? undefined : input.description.trim() || null,
      imageUrl,
      imagePublicId,
      sortOrder: input.sortOrder,
      isActive: input.isActive,
    },
    include: withProductCount,
  });

  if (existing.imagePublicId && category.imagePublicId !== existing.imagePublicId) {
    await destroyImagesQuietly([existing.imagePublicId]);
  }

  return addProductCount(category);
}

export async function deleteCategory(id: string) {
  const category = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });

  if (!category) throw ApiError.notFound("Category not found");

  if (category._count.products > 0) {
    const count = category._count.products;
    throw ApiError.conflict(
      `This category still has ${count} product${count === 1 ? "" : "s"}. Move or delete this category's products first, or deactivate the category instead.`,
    );
  }

  await prisma.category.delete({ where: { id } });
  await destroyImagesQuietly([category.imagePublicId]);
  return { message: "Category deleted successfully" };
}
