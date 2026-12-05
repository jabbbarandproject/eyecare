import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Eye,
  EyeOff,
  Glasses,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { getErrorMessage } from "../../api/axiosClient";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useAdminAuthStore } from "./useAdminAuthStore";

const DEMO = { email: "admin@lumeneyecare.test", password: "Admin@12345" };

export default function AdminLogin() {
  const user = useAdminAuthStore((state) => state.user);
  const status = useAdminAuthStore((state) => state.status);
  const bootstrap = useAdminAuthStore((state) => state.bootstrap);
  const login = useAdminAuthStore((state) => state.login);

  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || "/admin";

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  if (user) return <Navigate to={redirectTo} replace />;

  function updateField(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!form.email.trim() || !form.password) {
      setError("Enter your email and password to continue.");
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      toast.success("Welcome back.");
      navigate(redirectTo, { replace: true });
    } catch (loginError) {
      setError(getErrorMessage(loginError, "Unable to sign in."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="admin-root min-h-screen bg-sand-50">
      <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
        <aside className="relative hidden overflow-hidden bg-ink-900 p-10 text-sand-50 lg:flex lg:flex-col lg:justify-between">
          <div className="admin-grid-backdrop pointer-events-none absolute inset-0 opacity-80" />
          <div className="relative">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-amber-500 text-ink-950">
                <Eye className="size-5" />
              </span>
              <span className="font-display text-lg font-semibold tracking-tight">
                Lumen Eye Care
              </span>
            </Link>

            <div className="mt-16 max-w-md">
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.22em] text-amber-400">
                Practice operations
              </p>
              <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.08] tracking-tight">
                Run the clinic.
                <br />
                Sell the frames.
              </h1>
              <p className="mt-5 text-sm leading-relaxed text-mist-200/85">
                One workspace for orders, appointments, the optical catalog, and
                everything your front desk needs to keep patients moving.
              </p>
            </div>

            <ul className="mt-10 space-y-4 text-sm">
              <Feature icon={CalendarCheck} title="Appointments">
                Confirm requests, track today's schedule, and update visit outcomes.
              </Feature>
              <Feature icon={Glasses} title="Catalog & stock">
                Manage frames, lenses, pricing, and low-stock thresholds.
              </Feature>
              <Feature icon={ShieldCheck} title="Secure access">
                Owner-only access backed by an httpOnly session cookie.
              </Feature>
            </ul>
          </div>

          <p className="relative text-xs text-mist-300/70">
            Demo environment — no real medical or payment data.
          </p>
        </aside>

        <main className="flex items-center justify-center px-6 py-12">
          <div className="w-full max-w-sm">
            <div className="mb-8 flex items-center justify-between lg:hidden">
              <Link to="/" className="inline-flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-lg bg-ink-900 text-amber-400">
                  <Eye className="size-4" />
                </span>
                <span className="font-display text-base font-semibold text-ink-900">
                  Lumen Eye Care
                </span>
              </Link>
            </div>

            <p className="text-[0.68rem] font-bold uppercase tracking-[0.2em] text-amber-600">
              Admin portal
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink-900">
              Sign in to your workspace
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-500">
              This area is restricted to the store owner.
            </p>

            {status === "forbidden" ? (
              <div className="mt-5 rounded-xl border border-solid border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
                The previous session does not have admin access. Sign in with the
                owner account to continue.
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="admin-email">Email address</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
                  <Input
                    id="admin-email"
                    type="email"
                    autoComplete="username"
                    placeholder="you@lumeneyecare.test"
                    className="pl-9"
                    value={form.email}
                    onChange={(event) => updateField("email", event.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="admin-password">Password</Label>
                </div>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
                  <Input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="px-9"
                    value={form.password}
                    onChange={(event) => updateField("password", event.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-ink-400 transition-colors hover:bg-mist-100 hover:text-ink-800"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              {error ? (
                <div
                  role="alert"
                  className="rounded-xl border border-solid border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                >
                  {error}
                </div>
              ) : null}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "Signing in…" : "Sign in"}
                {!submitting ? <ArrowRight className="size-4" /> : null}
              </Button>
            </form>

            <div className="mt-6 rounded-xl border border-dashed border-solid border-sand-300 bg-white/60 p-4">
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-ink-500">
                Demo owner account
              </p>
              <dl className="mt-2 space-y-1 text-xs text-ink-600">
                <div className="flex justify-between gap-3">
                  <dt className="font-semibold text-ink-800">Owner</dt>
                  <dd className="truncate">admin@lumeneyecare.test / Admin@12345</dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={() => setForm(DEMO)}
                className="mt-3 text-xs font-bold text-amber-700 underline-offset-2 hover:underline"
              >
                Fill admin credentials
              </button>
            </div>

            <Link
              to="/"
              className="mt-8 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 transition-colors hover:text-ink-900"
            >
              <ArrowLeft className="size-3.5" />
              Back to storefront
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}

function Feature({ icon: Icon, title, children }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-amber-400">
        <Icon className="size-4" />
      </span>
      <span>
        <span className="block font-semibold text-sand-50">{title}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-mist-200/75">
          {children}
        </span>
      </span>
    </li>
  );
}
