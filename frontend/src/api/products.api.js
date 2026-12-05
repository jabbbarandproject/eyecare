import { axiosClient } from "./axiosClient";

export const productsApi = {
  list: async (params = {}) => {
    const response = await axiosClient.get("/products", { params });
    return { items: response.data, meta: response.meta };
  },

  get: async (identifier) => {
    const response = await axiosClient.get(`/products/${encodeURIComponent(identifier)}`);
    return response.data;
  },
};
