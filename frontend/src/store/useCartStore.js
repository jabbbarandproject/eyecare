import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { promosApi } from "../api/promos.api";
import { useSettingsStore } from "./useSettingsStore";

/** Delivery and tax rules from Admin → Settings (defaults until they load). */
function pricingSettings() {
  const { shipping, tax } = useSettingsStore.getState().settings;
  return {
    freeThreshold: Number(shipping.freeThreshold) || 0,
    fee: Number(shipping.fee) || 0,
    taxPercent: Number(tax.percent) || 0,
  };
}

const round2 = (value) => Math.round(value * 100) / 100;

function imageUrl(product) {
  const first = product.images?.[0];
  return typeof first === "string" ? first : first?.url ?? "";
}

function computeDiscount(promo, subtotal) {
  if (!promo || subtotal <= 0) return 0;
  if (promo.minSubtotal && subtotal < promo.minSubtotal) return 0;

  let discount =
    promo.type === "PERCENTAGE"
      ? (subtotal * Number(promo.value ?? 0)) / 100
      : Number(promo.value ?? 0);

  if (promo.maxDiscount !== null && promo.maxDiscount !== undefined) {
    discount = Math.min(discount, Number(promo.maxDiscount));
  }

  return Math.min(Math.round((discount + Number.EPSILON) * 100) / 100, subtotal);
}

/**
 * Global cart store (Zustand + localStorage).
 *
 * Promo codes are validated by the API. Totals are for display only — the
 * backend recalculates prices, discounts, shipping, and tax on order creation.
 */
export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      promoCode: null,
      promo: null,

      addItem: (product, qty = 1) => {
        const stock = Number(product.stock);
        const hasStockValue = Number.isFinite(stock);
        const maxQty = hasStockValue ? Math.max(0, stock) : Infinity;

        if (maxQty <= 0) return;

        set((state) => {
          const existing = state.items.find((item) => item.id === product.id);

          if (existing) {
            return {
              items: state.items.map((item) =>
                item.id === product.id
                  ? {
                      ...item,
                      qty: Math.min(item.qty + qty, maxQty),
                      stock: Number.isFinite(stock) ? stock : item.stock ?? null,
                    }
                  : item
              ),
            };
          }

          return {
            items: [
              ...state.items,
              {
                id: product.id,
                name: product.name,
                price: Number(product.price ?? 0),
                image: imageUrl(product),
                colorway: product.colorway ?? "",
                qty: Math.min(qty, maxQty),
                stock: Number.isFinite(stock) ? stock : null,
              },
            ],
          };
        });

        get().syncPromo();
      },

      updateQty: (id, qty) => {
        if (qty <= 0) {
          get().removeItem(id);
          return;
        }

        set((state) => ({
          items: state.items.map((item) =>
            item.id === id
              ? {
                  ...item,
                  qty: item.stock ? Math.min(qty, item.stock) : qty,
                }
              : item
          ),
        }));

        get().syncPromo();
      },

      removeItem: (id) => {
        set((state) => ({ items: state.items.filter((item) => item.id !== id) }));
        get().syncPromo();
      },

      clearCart: () => set({ items: [], promoCode: null, promo: null }),

      applyPromo: async (code) => {
        const promo = await promosApi.validate({
          code: code.trim().toUpperCase(),
          subtotal: get().getSubtotal(),
        });

        set({ promoCode: promo.code, promo });
        return promo;
      },

      removePromo: () => set({ promoCode: null, promo: null }),

      /** Drops the promo when the cart no longer meets its minimum subtotal. */
      syncPromo: () => {
        const { promo } = get();
        if (!promo) return;

        if (get().getSubtotal() < Number(promo.minSubtotal ?? 0)) {
          set({ promoCode: null, promo: null });
        }
      },

      getItemCount: () => get().items.reduce((sum, item) => sum + item.qty, 0),

      getSubtotal: () =>
        get().items.reduce((sum, item) => sum + item.price * item.qty, 0),

      getDiscount: () => computeDiscount(get().promo, get().getSubtotal()),

      getShipping: () => {
        if (get().items.length === 0) return 0;
        const { freeThreshold, fee } = pricingSettings();
        return get().getSubtotal() >= freeThreshold ? 0 : fee;
      },

      // Same formula as the backend: tax applies to the subtotal after discounts.
      getTax: () => {
        const { taxPercent } = pricingSettings();
        if (!taxPercent) return 0;
        return round2(((get().getSubtotal() - get().getDiscount()) * taxPercent) / 100);
      },

      getTotal: () => {
        const subtotal = get().getSubtotal();
        const discount = get().getDiscount();
        const shipping = get().getShipping();
        const tax = get().getTax();
        return Math.max(subtotal - discount + shipping + tax, 0);
      },
    }),
    {
      name: "lumen-cart-storage",
      storage: createJSONStorage(() => localStorage),
      version: 3,
      partialize: (state) => ({
        items: state.items,
        promoCode: state.promoCode,
        promo: state.promo,
      }),
      migrate: (persistedState, version) => {
        if (!persistedState) return persistedState;

        // Versions 1–2 stored mock product IDs that do not exist in the API,
        // so those carts cannot be checked out. Start them fresh.
        if (version < 3) {
          return { items: [], promoCode: null, promo: null };
        }

        return persistedState;
      },
    }
  )
);
