import { create } from "zustand";
import { doctorsApi } from "../api/doctors.api";
import { servicesApi } from "../api/services.api";
import { getErrorMessage } from "../api/axiosClient";
import { normalizeDoctor, normalizeService } from "../lib/adapters";

/** Cached clinic catalog shared by the Services and Appointment pages. */
export const useClinicStore = create((set, get) => ({
  services: [],
  doctors: [],
  loading: false,
  error: null,
  loaded: false,

  fetchClinic: async ({ force = false } = {}) => {
    if (get().loading) return;
    if (get().loaded && !force) return;

    set({ loading: true, error: null });

    try {
      const [services, doctors] = await Promise.all([
        servicesApi.list(),
        doctorsApi.list(),
      ]);

      set({
        services: services.map(normalizeService),
        doctors: doctors.map(normalizeDoctor),
        loading: false,
        loaded: true,
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, "Unable to load clinic services right now."),
      });
    }
  },

  getService: (identifier) =>
    get().services.find(
      (service) => service.id === identifier || service.slug === identifier
    ) ?? null,
}));
