/**
 * Storefront images that are not managed in the admin panel. They live in
 * Cloudinary under lumen_eyecare_aafi/site/ and are delivered through
 * `imageUrl()` so each one is resized and served in a modern format.
 */
const BASE = "https://res.cloudinary.com/dygjxmupk/image/upload";

export const SITE_IMAGES = {
  homeHero: `${BASE}/lumen_eyecare_aafi/site/home/hero.jpg`,
  aboutClinic: `${BASE}/lumen_eyecare_aafi/site/about/clinic.jpg`,
  productPlaceholder: `${BASE}/lumen_eyecare_aafi/site/placeholders/product.jpg`,
};
