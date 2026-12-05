import { axiosClient } from "./axiosClient";

export const promosApi = {
  validate: async (payload) => {
    const response = await axiosClient.post("/promos/validate", payload);
    return response.data;
  },
};
