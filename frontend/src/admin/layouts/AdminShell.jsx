import { useMemo, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  CalendarDays,
  Eye,
  Glasses,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Settings,
  ShoppingBag,
  Stethoscope,
  Tags,
  TicketPercent,
  UserRound,
  X,
} from "lucide-react";
import { cn, initials } from "../../lib/utils";
import { Button } from "../components/ui/button";
import { useAdminAuthStore } from "../auth/useAdminAuthStore";

const NAV_SECTIONS = [
  {
    label: "Overview",
    items: [{ to: "/admin", end: true, label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Operations",
    items: [
      { to: "/admin/orders", label: "Orders", icon: ShoppingBag },
      { to: "/admin/appointments", label: "Appointments", icon: CalendarDays },
      { to: "/admin/messages", label: "Messages", icon: Mail },
    ],
  },
  {
    label: "Catalog",
    items: [
      { to: "/admin/products", label: "Products", icon: Glasses },
      { to: "/admin/categories", label: "Categories", icon: Tags },
    ],
  },
  {
    label: "Clinic",
    items: [
      { to: "/admin/services", label: "Services", icon: Stethoscope },
      { to: "/admin/doctors", label: "Doctors", icon: UserRound },
    ],
  },
  {
    label: "Marketing",
    items: [{ to: "/admin/promos", label: "Promo codes", icon: TicketPercent }],
  },
  {
    label: "Administration",
    items: [{ to: "/admin/settings", label: "Settings", icon: Settings }],
  },
];

export default function AdminShell() {
  const user = useAdminAuthStore((state) => state.user);
  const logout = useAdminAuthStore((state) => state.logout);
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Owner-only panel: every section is visible to the signed-in owner.
  const sections = NAV_SECTIONS;

  const currentLabel = useMemo(() => {
    const match = NAV_SECTIONS.flatMap((section) => section.items).find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    );
    return match?.label ?? "Dashboard";
  }, [location.pathname]);

  async function handleLogout() {
    await logout();
    toast.success("Signed out of the admin portal.");
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="admin-root min-h-screen bg-sand-50">
      <div className="flex min-h-screen">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-ink-900 lg:flex">
          <SidebarContent
            sections={sections}
            user={user}
            currentLabel={currentLabel}
            onLogout={handleLogout}
          />
        </aside>

        {/* Mobile drawer */}
        {mobileOpen ? (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              type="button"
              aria-label="Close navigation"
              className="absolute inset-0 bg-ink-950/55 backdrop-blur-[2px]"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-ink-900 shadow-lift">
              <SidebarContent
                sections={sections}
                user={user}
                currentLabel={currentLabel}
                onLogout={handleLogout}
                onNavigate={() => setMobileOpen(false)}
                onClose={() => setMobileOpen(false)}
              />
            </aside>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-solid border-sand-200 bg-sand-50/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <Button
                variant="outline"
                size="iconSm"
                className="lg:hidden"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
              >
                <Menu />
              </Button>
              <div className="min-w-0">
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-ink-400">
                  Admin
                </p>
                <p className="truncate text-sm font-bold text-ink-900">{currentLabel}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/"
                className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-500 transition-colors hover:bg-mist-100 hover:text-ink-900 sm:inline-flex"
              >
                <Eye className="size-3.5" />
                View storefront
              </Link>
              <div className="hidden h-6 w-px bg-sand-200 sm:block" />
              <div className="flex items-center gap-2 rounded-xl border border-solid border-sand-200 bg-white px-2 py-1.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-ink-900 text-[0.7rem] font-bold text-amber-400">
                  {initials(user?.firstName, user?.lastName, user?.email)}
                </span>
                <div className="hidden leading-tight sm:block">
                  <p className="max-w-[10rem] truncate text-xs font-bold text-ink-900">
                    {[user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.email}
                  </p>
                  <p className="text-[0.6rem] font-bold uppercase tracking-[0.12em] text-ink-400">
                    {user?.role}
                  </p>
                </div>
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Outlet />
          </main>

          <footer className="border-t border-solid border-sand-200 px-4 py-4 text-[0.68rem] text-ink-400 sm:px-6 lg:px-8">
            Lumen Eye Care admin · demo environment · no real medical or payment data
          </footer>
        </div>
      </div>
    </div>
  );
}

function SidebarContent({ sections, user, onLogout, onNavigate, onClose }) {
  return (
    <>
      <div className="flex h-16 shrink-0 items-center justify-between px-5">
        <Link to="/admin" onClick={onNavigate} className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-amber-500 text-ink-950">
            <Eye className="size-4" />
          </span>
          <span className="font-display text-base font-semibold tracking-tight text-sand-50">
            Lumen
          </span>
        </Link>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-mist-300 transition-colors hover:bg-white/10 hover:text-sand-50"
            aria-label="Close navigation"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {sections.map((section) => (
          <div key={section.label} className="mb-5">
            <p className="px-2.5 pb-1.5 text-[0.6rem] font-bold uppercase tracking-[0.18em] text-mist-300/55">
              {section.label}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-white/10 text-sand-50"
                          : "text-mist-200/70 hover:bg-white/5 hover:text-sand-50"
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <item.icon
                          className={cn(
                            "size-4 shrink-0 transition-colors",
                            isActive ? "text-amber-400" : "text-mist-300/60 group-hover:text-amber-400"
                          )}
                        />
                        <span className="truncate">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-solid border-white/10 p-3">
        <div className="flex items-center gap-2.5 rounded-xl bg-white/5 p-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-xs font-bold text-ink-950">
            {initials(user?.firstName, user?.lastName, user?.email)}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-xs font-bold text-sand-50">
              {[user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.email}
            </p>
            <p className="truncate text-[0.62rem] text-mist-300/65">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="rounded-lg p-1.5 text-mist-300/70 transition-colors hover:bg-white/10 hover:text-sand-50"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </>
  );
}
