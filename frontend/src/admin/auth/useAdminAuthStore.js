import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { authApi } from "../../api/auth.api";

/** The admin panel is owner-only: ADMIN is the only role the API issues. */
export const STAFF_ROLES = ["ADMIN"];

export function isStaffRole(role) {
  return STAFF_ROLES.includes(role);
}

/**
 * Admin-side session store.
 *
 * It reuses the API's httpOnly cookie but keeps its own persisted cache and
 * refuses sessions that do not carry the owner's ADMIN role.
 */
export const useAdminAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      status: "idle", // idle | loading | authenticated | guest | forbidden
      initialized: false,

      bootstrap: async () => {
        if (get().initialized) return get().user;
        if (get().status === "loading") return get().user;

        set({ status: "loading" });

        try {
          const user = await authApi.me();
          if (!isStaffRole(user?.role)) {
            set({ user: null, status: "forbidden", initialized: true });
            return null;
          }
          set({ user, status: "authenticated", initialized: true });
          return user;
        } catch {
          set({ user: null, status: "guest", initialized: true });
          return null;
        }
      },

      login: async (credentials) => {
        const user = await authApi.login(credentials);

        if (!isStaffRole(user?.role)) {
          set({ user: null, status: "forbidden", initialized: true });
          const error = new Error("This account does not have admin access.");
          error.status = 403;
          throw error;
        }

        set({ user, status: "authenticated", initialized: true });
        return user;
      },

      logout: async () => {
        try {
          await authApi.logout();
        } finally {
          set({ user: null, status: "guest", initialized: true });
        }
      },

      isAdmin: () => get().user?.role === "ADMIN",
    }),
    {
      name: "lumen-admin-auth",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ user: state.user }),
    }
  )
);
