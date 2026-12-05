import { axiosClient } from "./axiosClient";

export const doctorsApi = {
  list: async () => {
    const response = await axiosClient.get("/doctors");
    return response.data;
  },

  get: async (identifier) => {
    const response = await axiosClient.get(`/doctors/${encodeURIComponent(identifier)}`);
    return response.data;
  },
};
