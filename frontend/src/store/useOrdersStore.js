import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

/**
 * Persisted order history. Checkout writes the server response here so the
 * confirmation page survives a refresh without another API call.
 */
export const useOrdersStore = create(
  persist(
    (set, get) => ({
      orders: [],

      addOrder: (order) => {
        set((state) => ({
          orders: [
            order,
            ...state.orders.filter(
              (existing) => existing.orderNumber !== order.orderNumber
            ),
          ],
        }));
      },

      /** Merges fields into a saved order (e.g. after a card payment). */
      updateOrder: (orderNumber, patch) => {
        set((state) => ({
          orders: state.orders.map((order) =>
            order.orderNumber === orderNumber ? { ...order, ...patch } : order
          ),
        }));
      },

      getOrderById: (identifier) =>
        get().orders.find(
          (order) => order.id === identifier || order.orderNumber === identifier
        ) ?? null,

      clearOrders: () => set({ orders: [] }),
    }),
    {
      name: "lumen-orders-storage",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
