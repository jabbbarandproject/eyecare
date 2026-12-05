export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/**
 * Produces a slug that is not already taken. `exists` is supplied by the
 * caller so the helper stays model-agnostic.
 */
export async function createUniqueSlug(
  base: string,
  exists: (slug: string) => Promise<boolean>,
  fallback = "item",
): Promise<string> {
  const root = slugify(base) || fallback;
  let candidate = root;
  let suffix = 2;

  while (await exists(candidate)) {
    candidate = `${root}-${suffix}`;
    suffix += 1;

    if (suffix > 100) {
      return `${root}-${Date.now().toString(36)}`;
    }
  }

  return candidate;
}
