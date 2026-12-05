import { axiosClient } from "../axiosClient";

export const adminMessagesApi = {
  list: async (params = {}) => {
    const response = await axiosClient.get("/admin/messages", { params });
    return { items: response.data, meta: response.meta };
  },

  get: async (id) => {
    const response = await axiosClient.get(`/admin/messages/${id}`);
    return response.data;
  },

  updateStatus: async (id, payload) => {
    const response = await axiosClient.patch(`/admin/messages/${id}/status`, payload);
    return response.data;
  },

  remove: async (id) => {
    const response = await axiosClient.delete(`/admin/messages/${id}`);
    return response.data;
  },
};
