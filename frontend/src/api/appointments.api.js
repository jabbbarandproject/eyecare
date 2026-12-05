import { axiosClient } from "./axiosClient";

export const appointmentsApi = {
  create: async (payload) => {
    const response = await axiosClient.post("/appointments", payload);
    return response.data;
  },

  track: async (reference, email) => {
    const response = await axiosClient.get(
      `/appointments/track/${encodeURIComponent(reference)}`,
      { params: { email } }
    );
    return response.data;
  },
};
