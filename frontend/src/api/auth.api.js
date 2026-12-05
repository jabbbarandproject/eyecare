import { axiosClient } from "./axiosClient";

export const authApi = {
  login: async (payload) => {
    const response = await axiosClient.post("/auth/login", payload);
    return response.data;
  },

  logout: async () => {
    await axiosClient.post("/auth/logout");
  },

  me: async () => {
    const response = await axiosClient.get("/auth/me");
    return response.data;
  },

  updateProfile: async (payload) => {
    const response = await axiosClient.patch("/auth/me", payload);
    return response.data;
  },

  changePassword: async (payload) => {
    const response = await axiosClient.patch("/auth/me/password", payload);
    return response.data;
  },
};
