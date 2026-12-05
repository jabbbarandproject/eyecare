import { axiosClient } from "../axiosClient";

export const adminServicesApi = {
  list: async () => {
    const response = await axiosClient.get("/admin/services");
    return response.data;
  },

  create: async (payload) => {
    const response = await axiosClient.post("/admin/services", payload);
    return response.data;
  },

  update: async (id, payload) => {
    const response = await axiosClient.patch(`/admin/services/${id}`, payload);
    return response.data;
  },

  remove: async (id) => {
    const response = await axiosClient.delete(`/admin/services/${id}`);
    return response.data;
  },
};
