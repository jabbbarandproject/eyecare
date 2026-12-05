import { axiosClient } from "./axiosClient";

export const contactApi = {
  create: async (payload) => {
    const response = await axiosClient.post("/contact", payload);
    return response.data;
  },
};
