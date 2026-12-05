import { axiosClient } from "./axiosClient";

export const ordersApi = {
  create: async (payload) => {
    const response = await axiosClient.post("/orders", payload);
    return response.data;
  },

  track: async (orderNumber, email) => {
    const response = await axiosClient.get(
      `/orders/track/${encodeURIComponent(orderNumber)}`,
      { params: { email } }
    );
    return response.data;
  },
};
