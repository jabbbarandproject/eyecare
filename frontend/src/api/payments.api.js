import { axiosClient } from "./axiosClient";

export const paymentsApi = {
  /** Public payment config: whether Paddle card checkout is available. */
  getConfig: async () => {
    const response = await axiosClient.get("/payments/config");
    return response.data;
  },

  /** Opens (or reuses) a Paddle transaction for an unpaid card order. */
  startOrderPayment: async (orderNumber, email) => {
    const response = await axiosClient.post(
      `/payments/orders/${encodeURIComponent(orderNumber)}`,
      { email }
    );
    return response.data;
  },

  /** Drops an unpaid card order after the customer closes the payment form. */
  releaseOrder: async (orderNumber, email) => {
    const response = await axiosClient.post(
      `/payments/orders/${encodeURIComponent(orderNumber)}/release`,
      { email }
    );
    return response.data;
  },
};
