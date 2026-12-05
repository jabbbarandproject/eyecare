import { axiosClient } from "./axiosClient";

export const categoriesApi = {
  list: async () => {
    const response = await axiosClient.get("/categories");
    return response.data;
  },

  get: async (identifier) => {
    const response = await axiosClient.get(`/categories/${encodeURIComponent(identifier)}`);
    return response.data;
  },
};
