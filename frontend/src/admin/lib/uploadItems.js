import { deleteImage } from "../../api/admin/uploads.api";

/**
 * Upload items are the client-side model behind <ImageUploader />.
 *
 * {
 *   key: string,            // stable React key
 *   url: string,            // remote URL once uploaded (or for saved images)
 *   publicId: string|null,  // Cloudinary public id, when known
 *   alt: string,
 *   status: "done" | "uploading" | "error",
 *   progress: number,       // 0-100 while uploading
 *   error: string,
 *   isNew: boolean,         // uploaded in this form session and not saved yet
 *   file?: File,            // kept until the upload succeeds (enables retry)
 *   previewUrl?: string,    // object URL shown while uploading
 * }
 */

let counter = 0;

export function createUploadKey() {
  counter += 1;
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `upload-${Date.now()}-${counter}`;
}

/** Convert a saved image (`{ url, publicId?, alt? }` or a plain URL) into an item. */
export function toUploadItem(image) {
  if (!image) return null;
  const source = typeof image === "string" ? { url: image } : image;
  if (!source.url) return null;

  return {
    key: source.id ?? createUploadKey(),
    url: source.url,
    publicId: source.publicId ?? null,
    alt: source.alt ?? "",
    status: "done",
    progress: 100,
    error: "",
    isNew: false,
  };
}

export function toUploadItems(images) {
  return (images ?? []).map(toUploadItem).filter(Boolean);
}

/** Product `images` payload: finished uploads only, in display order. */
export function toImagePayload(items) {
  return (items ?? [])
    .filter((item) => item.status === "done" && item.url)
    .map((item, index) => ({
      url: item.url,
      ...(item.publicId ? { publicId: item.publicId } : {}),
      ...(item.alt?.trim() ? { alt: item.alt.trim() } : {}),
      sortOrder: index,
    }));
}

export function hasPendingUploads(items) {
  const list = Array.isArray(items) ? items : items ? [items] : [];
  return list.some((item) => item?.status === "uploading");
}

export function hasFailedUploads(items) {
  const list = Array.isArray(items) ? items : items ? [items] : [];
  return list.some((item) => item?.status === "error");
}

/**
 * Best-effort cleanup for images uploaded in a form that is then cancelled.
 * Pass `keep` with the items that ended up saved so they are not deleted.
 */
export function discardNewUploads(items, keep = []) {
  const list = Array.isArray(items) ? items : items ? [items] : [];
  const keepIds = new Set(
    (Array.isArray(keep) ? keep : [keep]).map((item) => item?.publicId).filter(Boolean)
  );

  list
    .filter((item) => item?.isNew && item.publicId && !keepIds.has(item.publicId))
    .forEach((item) => {
      deleteImage(item.publicId).catch(() => {});
    });
}
