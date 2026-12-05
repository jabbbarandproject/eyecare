/**
 * Image delivery helpers.
 *
 * Cloudinary URLs get on-the-fly transformations inserted after `/upload/`
 * (`f_auto,q_auto,c_fill,w_…,h_…`) so the browser downloads an appropriately
 * sized, modern-format file. Any other URL (e.g. picsum.photos seed data) is
 * returned unchanged.
 */

const CLOUDINARY_HOST = "res.cloudinary.com";
const UPLOAD_SEGMENT = "/upload/";

function isCloudinaryUrl(url) {
  try {
    return new URL(url).hostname === CLOUDINARY_HOST;
  } catch {
    return false;
  }
}

/**
 * @param {string | null | undefined} url
 * @param {{ width?: number, height?: number, crop?: string }} [options]
 * @returns {string} the transformed URL, the original URL, or "" when empty.
 */
export function imageUrl(url, { width, height, crop = "c_fill" } = {}) {
  if (!url || typeof url !== "string") return "";
  if (!isCloudinaryUrl(url)) return url;

  const index = url.indexOf(UPLOAD_SEGMENT);
  if (index === -1) return url;

  const transforms = ["f_auto", "q_auto"];
  if (width || height) transforms.push(crop);
  if (width) transforms.push(`w_${Math.round(width)}`);
  if (height) transforms.push(`h_${Math.round(height)}`);

  const head = url.slice(0, index + UPLOAD_SEGMENT.length);
  const tail = url.slice(index + UPLOAD_SEGMENT.length);
  return `${head}${transforms.join(",")}/${tail}`;
}

/**
 * Shared size presets (pixel sizes are ~2x the CSS box for sharp HiDPI
 * output) so admin and storefront request consistent, cacheable variants.
 */
export const IMAGE_SIZES = {
  adminThumb: { width: 96, height: 96 },
  adminPreview: { width: 320, height: 320 },
  card: { width: 600, height: 600 },
  detail: { width: 1200, height: 1200 },
  detailThumb: { width: 144, height: 144 },
  cartThumb: { width: 180, height: 180 },
  miniThumb: { width: 96, height: 96 },
  categoryTile: { width: 600, height: 750 },
  hero: { width: 880, height: 1100 },
  aboutHero: { width: 960, height: 1200 },
  doctor: { width: 640, height: 672 },
};
