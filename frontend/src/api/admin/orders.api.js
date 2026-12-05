import { axiosClient } from "../axiosClient";

export const adminOrdersApi = {
  list: async (params = {}) => {
    const response = await axiosClient.get("/admin/orders", { params });
    return { items: response.data, meta: response.meta };
  },

  get: async (id) => {
    const response = await axiosClient.get(`/admin/orders/${id}`);
    return response.data;
  },

  updateStatus: async (id, payload) => {
    const response = await axiosClient.patch(`/admin/orders/${id}/status`, payload);
    return response.data;
  },

  updatePayment: async (id, payload) => {
    const response = await axiosClient.patch(`/admin/orders/${id}/payment`, payload);
    return response.data;
  },
};
