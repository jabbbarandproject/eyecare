import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../utils/ApiError.js";
import { generateSku } from "../../utils/ids.js";
import { buildPaginationMeta, getPagination } from "../../utils/pagination.js";
import { createUniqueSlug } from "../../utils/slug.js";
import { destroyImagesQuietly } from "../uploads/upload.service.js";
import type {
  AdminProductQuery,
  CreateProductBody,
  ProductQuery,
  UpdateProductBody,
} from "./product.validation.js";

const productInclude = {
  category: { select: { id: true, name: true, slug: true } },
  images: { orderBy: { sortOrder: "asc" as const } },
} as const;

const sortMap: Record<
  NonNullable<ProductQuery["sort"]>,
  Prisma.ProductOrderByWithRelationInput
> = {
  popularity: { popularity: "desc" },
  "price-asc": { price: "asc" },
  "price-desc": { price: "desc" },
  rating: { ratingAvg: "desc" },
  newest: { createdAt: "desc" },
};

function buildWhere(query: ProductQuery, admin: boolean): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = {};

  if (!admin) where.status = "ACTIVE";
  if (admin && (query as AdminProductQuery).status) {
    where.status = (query as AdminProductQuery).status;
  }

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: "insensitive" } },
      { description: { contains: query.search, mode: "insensitive" } },
      { sku: { contains: query.search, mode: "insensitive" } },
      { colorway: { contains: query.search, mode: "insensitive" } },
    ];
  }

  if (query.category) {
    where.category = {
      OR: [{ slug: query.category }, { name: query.category }],
    };
  }

  if (query.frameShape) where.frameShape = query.frameShape;
  if (query.gender) where.gender = query.gender;

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.price = {
      ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
      ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
    };
  }

  if (query.featured === "true") where.isFeatured = true;
  if (query.featured === "false") where.isFeatured = false;

  return where;
}

async function listProducts(query: ProductQuery, admin: boolean) {
  const { page, limit, skip, take } = getPagination(query);
  const where = buildWhere(query, admin);
  const orderBy = sortMap[query.sort ?? "popularity"];

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take,
      include: productInclude,
    }),
    prisma.product.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export function listPublicProducts(query: ProductQuery) {
  return listProducts(query, false);
}

export function listAdminProducts(query: AdminProductQuery) {
  return listProducts(query, true);
}

export async function getProduct(identifier: string, admin = false) {
  const product = await prisma.product.findFirst({
    where: {
      OR: [{ id: identifier }, { slug: identifier }, { sku: identifier }],
      ...(admin ? {} : { status: "ACTIVE" }),
    },
    include: productInclude,
  });

  if (!product) throw ApiError.notFound("Product not found");
  return product;
}

function toImageRows(images: NonNullable<CreateProductBody["images"]>) {
  return images.map((image, index) => ({
    url: image.url,
    publicId: image.publicId?.trim() || null,
    alt: image.alt?.trim() || null,
    sortOrder: image.sortOrder ?? index,
  }));
}

async function assertCategory(categoryId: string) {
  const category = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!category) throw ApiError.badRequest("Selected category does not exist");
  return category;
}

export async function createProduct(input: CreateProductBody) {
  await assertCategory(input.categoryId);

  const slug = await createUniqueSlug(
    input.slug || input.name,
    async (candidate) =>
      (await prisma.product.count({ where: { slug: candidate } })) > 0,
    "product",
  );

  return prisma.product.create({
    data: {
      sku: input.sku?.trim() || generateSku("PRD"),
      name: input.name.trim(),
      slug,
      description: input.description.trim(),
      categoryId: input.categoryId,
      price: input.price,
      compareAtPrice: input.compareAtPrice ?? null,
      frameShape: input.frameShape?.trim() || null,
      gender: input.gender?.trim() || null,
      material: input.material?.trim() || null,
      lensType: input.lensType?.trim() || null,
      size: input.size?.trim() || null,
      colorway: input.colorway?.trim() || null,
      stock: input.stock ?? 0,
      lowStockThreshold: input.lowStockThreshold ?? 5,
      popularity: input.popularity ?? 0,
      status: input.status ?? "ACTIVE",
      isFeatured: input.isFeatured ?? false,
      images: input.images?.length
        ? {
            create: toImageRows(input.images),
          }
        : undefined,
    },
    include: productInclude,
  });
}

export async function updateProduct(id: string, input: UpdateProductBody) {
  const existing = await prisma.product.findUnique({
    where: { id },
    include: { images: { select: { publicId: true } } },
  });
  if (!existing) throw ApiError.notFound("Product not found");

  if (input.categoryId) await assertCategory(input.categoryId);

  let slug = input.slug?.trim();
  if (slug && slug !== existing.slug) {
    slug = await createUniqueSlug(
      slug,
      async (candidate) =>
        (await prisma.product.count({
          where: { slug: candidate, id: { not: id } },
        })) > 0,
      "product",
    );
  }

  const product = await prisma.product.update({
    where: { id },
    data: {
      sku: input.sku?.trim(),
      name: input.name?.trim(),
      slug,
      description: input.description?.trim(),
      categoryId: input.categoryId,
      price: input.price,
      compareAtPrice:
        input.compareAtPrice === undefined ? undefined : input.compareAtPrice,
      frameShape:
        input.frameShape === undefined ? undefined : input.frameShape.trim() || null,
      gender: input.gender === undefined ? undefined : input.gender.trim() || null,
      material:
        input.material === undefined ? undefined : input.material.trim() || null,
      lensType:
        input.lensType === undefined ? undefined : input.lensType.trim() || null,
      size: input.size === undefined ? undefined : input.size.trim() || null,
      colorway:
        input.colorway === undefined ? undefined : input.colorway.trim() || null,
      stock: input.stock,
      lowStockThreshold: input.lowStockThreshold,
      popularity: input.popularity,
      status: input.status,
      isFeatured: input.isFeatured,
      images: input.images
        ? {
            deleteMany: {},
            create: toImageRows(input.images),
          }
        : undefined,
    },
    include: productInclude,
  });

  if (input.images) {
    const kept = new Set(product.images.map((image) => image.publicId).filter(Boolean));
    await destroyImagesQuietly(
      existing.images
        .map((image) => image.publicId)
        .filter((publicId) => publicId && !kept.has(publicId)),
    );
  }

  return product;
}

export async function deleteProduct(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      _count: { select: { orderItems: true } },
      images: { select: { publicId: true } },
    },
  });

  if (!product) throw ApiError.notFound("Product not found");

  // Products referenced by past orders are archived instead of hard-deleted so
  // order history stays intact.
  if (product._count.orderItems > 0) {
    await prisma.product.update({
      where: { id },
      data: { status: "ARCHIVED", isFeatured: false },
    });
    return {
      message: "Product is referenced by orders and was archived instead of deleted",
    };
  }

  await prisma.product.delete({ where: { id } });
  // Only real deletions remove the images; archived products keep theirs.
  await destroyImagesQuietly(product.images.map((image) => image.publicId));
  return { message: "Product deleted successfully" };
}
