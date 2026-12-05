import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

/**
 * Shared Axios instance.
 *
 * - `withCredentials` is required so the httpOnly auth cookie is sent.
 * - The response interceptor unwraps the API envelope
 *   (`{ success, data, meta }`) and turns failed requests into a consistent
 *   `ApiError`-shaped Error with `status` and `errors`.
 */
export const axiosClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
  timeout: 20000,
});

axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const payload = error.response?.data;
    const apiError = new Error(
      payload?.message || error.message || "Something went wrong. Please try again."
    );

    apiError.status = error.response?.status ?? 0;
    apiError.errors = payload?.errors;
    apiError.isNetworkError = !error.response;

    return Promise.reject(apiError);
  }
);

/** Extracts a readable message from any thrown value. */
export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (!error) return fallback;
  if (typeof error === "string") return error;
  return error.message || fallback;
}

/**
 * Returns the field-level validation errors produced by the backend as a flat
 * `{ field: message }` map. The API sends `{ field: string[] }` and nested keys
 * such as `shippingAddress.fullName`, so we keep the first message and also
 * expose the leaf key for simple form fields.
 */
export function getFieldErrors(error) {
  const source = error?.errors;
  if (!source || typeof source !== "object" || Array.isArray(source)) return {};

  const result = {};

  for (const [key, value] of Object.entries(source)) {
    const message = Array.isArray(value) ? value[0] : value;
    if (!message || typeof message !== "string") continue;

    result[key] = message;

    const leaf = key.split(".").pop();
    if (leaf && !(leaf in result)) result[leaf] = message;
  }

  return result;
}
