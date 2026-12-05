/**
 * Adapters convert backend records into the shapes the UI already understands.
 * Keeping this in one place means pages/components never depend on raw API
 * field names such as `ratingAvg`, `photoUrl`, or `shippingAddress`.
 */

export function normalizeProduct(product) {
  if (!product) return null;

  const images = (product.images ?? [])
    .map((image) => (typeof image === "string" ? image : image?.url))
    .filter(Boolean);

  return {
    ...product,
    id: product.id,
    slug: product.slug,
    category: product.category?.name ?? product.category ?? "",
    categorySlug: product.category?.slug ?? product.categorySlug ?? "",
    categoryId: product.category?.id ?? product.categoryId ?? null,
    images,
    price: Number(product.price ?? 0),
    compareAtPrice:
      product.compareAtPrice === null || product.compareAtPrice === undefined
        ? null
        : Number(product.compareAtPrice),
    rating: Number(product.ratingAvg ?? product.rating ?? 0),
    reviewCount: Number(product.ratingCount ?? product.reviewCount ?? 0),
    stock: Number(product.stock ?? 0),
    inStock: Number(product.stock ?? 0) > 0,
  };
}

/**
 * Categories from `GET /categories`. `productCount` may arrive as Prisma's
 * `_count.products`, and `imageUrl` may be null.
 */
export function normalizeCategory(category) {
  if (!category) return null;

  const count = category.productCount ?? category._count?.products;

  return {
    ...category,
    imageUrl: category.imageUrl || null,
    productCount: typeof count === "number" ? count : null,
  };
}

export function normalizeService(service) {
  if (!service) return null;

  return {
    ...service,
    icon: service.icon || "🩺",
    priceFrom: Number(service.priceFrom ?? 0),
  };
}

export function normalizeDoctor(doctor) {
  if (!doctor) return null;

  return {
    ...doctor,
    photo: doctor.photoUrl ?? doctor.photo ?? "",
  };
}

export function normalizeOrder(order) {
  if (!order) return null;

  return {
    ...order,
    orderNumber: order.orderNumber ?? order.id,
    shippingAddress: order.shippingAddress ?? order.shipping_address ?? {},
    paymentMethod: String(order.paymentMethod ?? "").toUpperCase(),
    subtotal: Number(order.subtotal ?? 0),
    discount: Number(order.discount ?? 0),
    shipping: Number(order.shipping ?? 0),
    tax: Number(order.tax ?? 0),
    total: Number(order.total ?? 0),
    items: (order.items ?? []).map((item) => ({
      ...item,
      id: item.id ?? item.productId,
      productId: item.productId ?? item.id,
      image: item.image ?? "",
      price: Number(item.price ?? 0),
      qty: Number(item.qty ?? 0),
    })),
  };
}
