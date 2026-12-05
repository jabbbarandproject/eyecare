import { axiosClient } from "../axiosClient";

export const adminProductsApi = {
  list: async (params = {}) => {
    const response = await axiosClient.get("/admin/products", { params });
    return { items: response.data, meta: response.meta };
  },

  get: async (id) => {
    const response = await axiosClient.get(`/admin/products/${id}`);
    return response.data;
  },

  create: async (payload) => {
    const response = await axiosClient.post("/admin/products", payload);
    return response.data;
  },

  update: async (id, payload) => {
    const response = await axiosClient.patch(`/admin/products/${id}`, payload);
    return response.data;
  },

  remove: async (id) => {
    const response = await axiosClient.delete(`/admin/products/${id}`);
    return response.data;
  },
};
