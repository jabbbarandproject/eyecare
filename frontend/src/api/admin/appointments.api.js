import { axiosClient } from "../axiosClient";

export const adminAppointmentsApi = {
  list: async (params = {}) => {
    const response = await axiosClient.get("/admin/appointments", { params });
    return { items: response.data, meta: response.meta };
  },

  get: async (id) => {
    const response = await axiosClient.get(`/admin/appointments/${id}`);
    return response.data;
  },

  updateStatus: async (id, payload) => {
    const response = await axiosClient.patch(`/admin/appointments/${id}/status`, payload);
    return response.data;
  },
};
