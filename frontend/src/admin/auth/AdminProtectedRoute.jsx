import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { FullScreenLoader } from "../components/ui/spinner";
import { useAdminAuthStore } from "./useAdminAuthStore";

/**
 * Blocks the admin area until the session is validated and the role is allowed.
 */
export default function AdminProtectedRoute({ children, requireRole }) {
  const user = useAdminAuthStore((state) => state.user);
  const status = useAdminAuthStore((state) => state.status);
  const bootstrap = useAdminAuthStore((state) => state.bootstrap);
  const location = useLocation();

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  if (status === "idle" || status === "loading") {
    return <FullScreenLoader />;
  }

  if (!user) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (requireRole && user.role !== requireRole) {
    return (
      <div className="admin-root flex min-h-screen items-center justify-center bg-sand-50 p-6">
        <div className="w-full max-w-md rounded-2xl border border-solid border-sand-200 bg-white p-8 text-center shadow-panel">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl border border-solid border-amber-200 bg-amber-50 text-amber-700">
            <ShieldAlert className="size-6" />
          </div>
          <h1 className="font-display text-xl font-semibold text-ink-900">
            Admin access required
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-500">
            Your account has the <strong>{user.role}</strong> role. This section is
            restricted to administrators.
          </p>
          <a
            href="/admin"
            className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-ink-900 px-4 text-sm font-semibold text-sand-50 transition-colors hover:bg-ink-800"
          >
            Back to dashboard
          </a>
        </div>
      </div>
    );
  }

  return children;
}
