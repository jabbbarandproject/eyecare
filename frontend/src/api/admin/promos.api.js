import { axiosClient } from "../axiosClient";

export const adminPromosApi = {
  list: async () => {
    const response = await axiosClient.get("/admin/promos");
    return response.data;
  },

  create: async (payload) => {
    const response = await axiosClient.post("/admin/promos", payload);
    return response.data;
  },

  update: async (id, payload) => {
    const response = await axiosClient.patch(`/admin/promos/${id}`, payload);
    return response.data;
  },

  remove: async (id) => {
    const response = await axiosClient.delete(`/admin/promos/${id}`);
    return response.data;
  },
};
