import { axiosClient } from "./axiosClient";

export const settingsApi = {
  getPublic: async () => {
    const response = await axiosClient.get("/settings/public");
    return response.data;
  },
};
