import { create } from "zustand";
import { categoriesApi } from "../api/categories.api";
import { productsApi } from "../api/products.api";
import { getErrorMessage } from "../api/axiosClient";
import { normalizeCategory, normalizeProduct } from "../lib/adapters";

/**
 * Cached shop catalog. Products are fetched once and filtered client-side so
 * multi-select filters stay instant; the server remains the source of truth for
 * prices, stock, and order totals.
 */
export const useCatalogStore = create((set, get) => ({
  products: [],
  categories: [],
  loading: false,
  error: null,
  loaded: false,

  fetchCatalog: async ({ force = false } = {}) => {
    if (get().loading) return;
    if (get().loaded && !force) return;

    set({ loading: true, error: null });

    try {
      const [productsResult, categories] = await Promise.all([
        productsApi.list({ limit: 100 }),
        categoriesApi.list(),
      ]);

      set({
        products: productsResult.items.map(normalizeProduct),
        categories: (Array.isArray(categories) ? categories : [])
          .map(normalizeCategory)
          .filter(Boolean),
        loading: false,
        loaded: true,
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, "Unable to load the shop right now."),
      });
    }
  },

  getProduct: (identifier) =>
    get().products.find(
      (product) =>
        product.id === identifier ||
        product.slug === identifier ||
        product.sku === identifier
    ) ?? null,

  getRelatedProducts: (product, limit = 4) => {
    if (!product) return [];
    return get()
      .products.filter(
        (candidate) =>
          candidate.id !== product.id &&
          (candidate.categoryId === product.categoryId ||
            candidate.category === product.category)
      )
      .slice(0, limit);
  },
}));
