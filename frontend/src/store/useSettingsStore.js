import { create } from "zustand";
import { settingsApi } from "../api/settings.api";

/**
 * Public store settings managed from Admin → Settings (GET /settings/public).
 * The defaults match the seed data so the storefront works before they load;
 * the backend always recalculates totals at checkout.
 */
export const DEFAULT_SETTINGS = {
  store: {
    name: "Lumen Eye Care",
    email: "hello@lumeneyecare.example",
    phone: "(888) 555-1234",
    address: "128 Harbor View Avenue, Suite 300, Seacliff, CA 94920",
    hours: "Mon–Fri: 8am – 6pm · Sat: 9am – 3pm · Sun: Closed",
  },
  shipping: { fee: 9.95, freeThreshold: 150 },
  tax: { percent: 0 },
  payment: { cardEnabled: true, codEnabled: true },
  social: { instagram: "", facebook: "", linkedin: "" },
};

function merge(remote) {
  const result = {};
  for (const [key, defaults] of Object.entries(DEFAULT_SETTINGS)) {
    result[key] = { ...defaults, ...(remote?.[key] ?? {}) };
  }
  return result;
}

export const useSettingsStore = create((set, get) => ({
  settings: DEFAULT_SETTINGS,
  loaded: false,
  loading: false,

  fetchSettings: async ({ force = false } = {}) => {
    if (get().loading || (get().loaded && !force)) return;
    set({ loading: true });
    try {
      const remote = await settingsApi.getPublic();
      set({ settings: merge(remote), loaded: true, loading: false });
    } catch {
      // Keep the defaults; the storefront stays usable if settings can't load.
      set({ loading: false });
    }
  },
}));

/** Telephone link target: keep digits and a leading plus only. */
export function telHref(phone) {
  const cleaned = String(phone ?? "").replace(/[^\d+]/g, "");
  return cleaned ? `tel:${cleaned}` : undefined;
}
