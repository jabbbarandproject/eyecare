import { axiosClient } from "../axiosClient";

export const adminSettingsApi = {
  get: async () => {
    const response = await axiosClient.get("/admin/settings");
    return response.data;
  },

  update: async (settings) => {
    const response = await axiosClient.put("/admin/settings", { settings });
    return response.data;
  },
};
