import { axiosClient } from "../axiosClient";

export const adminDoctorsApi = {
  list: async () => {
    const response = await axiosClient.get("/admin/doctors");
    return response.data;
  },

  create: async (payload) => {
    const response = await axiosClient.post("/admin/doctors", payload);
    return response.data;
  },

  update: async (id, payload) => {
    const response = await axiosClient.patch(`/admin/doctors/${id}`, payload);
    return response.data;
  },

  remove: async (id) => {
    const response = await axiosClient.delete(`/admin/doctors/${id}`);
    return response.data;
  },
};
