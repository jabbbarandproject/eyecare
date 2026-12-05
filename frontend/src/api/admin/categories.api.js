import { axiosClient } from "../axiosClient";

export const adminCategoriesApi = {
  list: async () => {
    const response = await axiosClient.get("/admin/categories");
    return response.data;
  },

  create: async (payload) => {
    const response = await axiosClient.post("/admin/categories", payload);
    return response.data;
  },

  update: async (id, payload) => {
    const response = await axiosClient.patch(`/admin/categories/${id}`, payload);
    return response.data;
  },

  remove: async (id) => {
    const response = await axiosClient.delete(`/admin/categories/${id}`);
    return response.data;
  },
};
