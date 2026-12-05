/**
 * One-off migration: copy every image the app uses into Cloudinary and point
 * the database at the Cloudinary copies.
 *
 *   <CLOUDINARY_FOLDER>/
 *     products/<product-slug>/<product-slug>-<n>
 *     categories/<category-slug>
 *     doctors/<doctor-slug>
 *     site/home/hero, site/about/clinic, site/placeholders/product
 *
 * Safe to re-run: public ids are fixed, and rows that already hold a
 * Cloudinary URL are skipped.
 *
 * Run from backend/:  npx tsx scripts/migrate-images-to-cloudinary.ts
 */
import { cloudinary, cloudinaryFolder, isCloudinaryConfigured } from "../src/config/cloudinary.js";
import { prisma } from "../src/config/prisma.js";

/** Storefront images that live in the frontend code, not the database. */
const SITE_IMAGES = [
  { publicId: "site/home/hero", source: "https://picsum.photos/seed/lumen-hero/800/1000" },
  { publicId: "site/about/clinic", source: "https://picsum.photos/seed/lumen-clinic/700/560" },
  { publicId: "site/placeholders/product", source: "https://picsum.photos/seed/lumen-product/600/600" },
];

const isCloudinaryUrl = (url: string | null | undefined) =>
  Boolean(url && url.includes("res.cloudinary.com"));

const stats = { uploaded: 0, skipped: 0, failed: 0 };

/** Downloads `source` (following redirects) and uploads it under a fixed public id. */
async function upload(source: string, publicId: string) {
  const response = await fetch(source, { redirect: "follow" });
  if (!response.ok) throw new Error(`Download failed (${response.status}) for ${source}`);

  const type = response.headers.get("content-type") ?? "image/jpeg";
  const base64 = Buffer.from(await response.arrayBuffer()).toString("base64");

  const result = await cloudinary.uploader.upload(`data:${type};base64,${base64}`, {
    public_id: `${cloudinaryFolder}/${publicId}`,
    resource_type: "image",
    overwrite: true,
    invalidate: true,
  });

  stats.uploaded += 1;
  console.log(`  ✓ ${result.public_id}`);
  return { url: result.secure_url, publicId: result.public_id };
}

async function safely<T>(label: string, task: () => Promise<T>): Promise<T | null> {
  try {
    return await task();
  } catch (error) {
    stats.failed += 1;
    console.error(`  ✗ ${label}: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

async function migrateProducts() {
  console.log("\nProducts");
  const products = await prisma.product.findMany({
    select: { slug: true, images: { orderBy: { sortOrder: "asc" } } },
  });

  // Old URL -> new URL, used afterwards to fix image snapshots on order items.
  const replaced = new Map<string, string>();

  for (const product of products) {
    for (const [index, image] of product.images.entries()) {
      if (isCloudinaryUrl(image.url)) {
        stats.skipped += 1;
        continue;
      }
      const publicId = `products/${product.slug}/${product.slug}-${index + 1}`;
      const uploaded = await safely(publicId, () => upload(image.url, publicId));
      if (!uploaded) continue;

      await prisma.productImage.update({
        where: { id: image.id },
        data: { url: uploaded.url, publicId: uploaded.publicId },
      });
      replaced.set(image.url, uploaded.url);
    }
  }

  return replaced;
}

/** Categories had no image: give each one its first product photo, in its own folder. */
async function migrateCategories() {
  console.log("\nCategories");
  const categories = await prisma.category.findMany({
    select: {
      id: true,
      slug: true,
      imageUrl: true,
      products: {
        orderBy: { createdAt: "asc" },
        take: 1,
        select: { images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } } },
      },
    },
  });

  for (const category of categories) {
    if (isCloudinaryUrl(category.imageUrl)) {
      stats.skipped += 1;
      continue;
    }
    const source =
      category.imageUrl ||
      category.products[0]?.images[0]?.url ||
      `https://picsum.photos/seed/lumen-category-${category.slug}/640/480`;
    const publicId = `categories/${category.slug}`;
    const uploaded = await safely(publicId, () => upload(source, publicId));
    if (!uploaded) continue;

    await prisma.category.update({
      where: { id: category.id },
      data: { imageUrl: uploaded.url, imagePublicId: uploaded.publicId },
    });
  }
}

async function migrateDoctors() {
  console.log("\nDoctors");
  const doctors = await prisma.doctor.findMany({ select: { id: true, slug: true, photoUrl: true } });

  for (const doctor of doctors) {
    if (!doctor.photoUrl || isCloudinaryUrl(doctor.photoUrl)) {
      stats.skipped += 1;
      continue;
    }
    const publicId = `doctors/${doctor.slug}`;
    const uploaded = await safely(publicId, () => upload(doctor.photoUrl!, publicId));
    if (!uploaded) continue;

    await prisma.doctor.update({
      where: { id: doctor.id },
      data: { photoUrl: uploaded.url, photoPublicId: uploaded.publicId },
    });
  }
}

async function migrateOrderItemSnapshots(replaced: Map<string, string>) {
  let updated = 0;
  for (const [oldUrl, newUrl] of replaced) {
    const result = await prisma.orderItem.updateMany({ where: { image: oldUrl }, data: { image: newUrl } });
    updated += result.count;
  }
  console.log(`\nOrder items pointed at Cloudinary copies: ${updated}`);
}

async function migrateSiteImages() {
  console.log("\nSite");
  const urls: Record<string, string> = {};
  for (const image of SITE_IMAGES) {
    const uploaded = await safely(image.publicId, () => upload(image.source, image.publicId));
    if (uploaded) urls[image.publicId] = uploaded.url;
  }
  return urls;
}

async function main() {
  if (!isCloudinaryConfigured) {
    throw new Error("Cloudinary credentials are missing from backend/.env");
  }
  console.log(`Uploading to Cloudinary folder "${cloudinaryFolder}"`);

  const replaced = await migrateProducts();
  await migrateCategories();
  await migrateDoctors();
  await migrateOrderItemSnapshots(replaced);
  const siteUrls = await migrateSiteImages();

  console.log("\nSite image URLs (for the frontend):");
  console.log(JSON.stringify(siteUrls, null, 2));
  console.log(`\nDone: ${stats.uploaded} uploaded, ${stats.skipped} already on Cloudinary, ${stats.failed} failed.`);
  if (stats.failed) process.exitCode = 1;
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
