import { axiosClient } from "../axiosClient";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
];

export const adminUploadsApi = {
  /**
   * Upload one image to Cloudinary through the API.
   *
   * The shared axios instance defaults to `Content-Type: application/json`,
   * which makes axios 1.x serialise FormData into JSON. Overriding it with
   * `multipart/form-data` makes axios send real multipart and append the
   * boundary itself.
   *
   * @returns {Promise<{ url: string, publicId: string, width: number, height: number, format: string, bytes: number }>}
   */
  uploadImage: async (file, { folder, onProgress, signal } = {}) => {
    const formData = new FormData();
    formData.append("file", file);
    if (folder) formData.append("folder", folder);

    const response = await axiosClient.post("/admin/uploads/image", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 120000,
      signal,
      onUploadProgress: (event) => {
        if (!onProgress) return;
        const total = event.total || file.size || 0;
        const percent = total ? Math.min(100, Math.round((event.loaded / total) * 100)) : 0;
        onProgress(percent);
      },
    });

    return response.data;
  },

  /** Best-effort removal of an uploaded image that was never saved. */
  deleteImage: async (publicId) => {
    if (!publicId) return;
    await axiosClient.delete("/admin/uploads/image", { data: { publicId } });
  },
};

export const { uploadImage, deleteImage } = adminUploadsApi;
