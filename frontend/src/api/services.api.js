import { axiosClient } from "./axiosClient";

export const servicesApi = {
  list: async () => {
    const response = await axiosClient.get("/services");
    return response.data;
  },

  get: async (identifier) => {
    const response = await axiosClient.get(`/services/${encodeURIComponent(identifier)}`);
    return response.data;
  },
};
