import { axiosClient } from "../axiosClient";

export const adminDashboardApi = {
  stats: async () => {
    const response = await axiosClient.get("/admin/dashboard/stats");
    return response.data;
  },
};
