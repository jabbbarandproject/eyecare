import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarDays,
  CircleDollarSign,
  Glasses,
  Mail,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";
import { adminDashboardApi } from "../../api/admin";
import { getErrorMessage } from "../../api/axiosClient";
import { formatCurrency, formatDate, formatDateTime, formatTime } from "../../lib/utils";
import { PageHeader } from "../components/PageHeader";
import { StatCard } from "../components/StatCard";
import { StatusBadge } from "../components/StatusBadge";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { ErrorState, LoadingState } from "../components/ui/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await adminDashboardApi.stats();
      setStats(data);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Unable to load dashboard stats."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title="Good to see you."
        description="A live snapshot of storefront sales, clinic appointments, and catalog health."
        actions={
          <Button variant="outline" onClick={load} disabled={loading}>
            <RefreshCw className={loading ? "animate-spin" : undefined} />
            Refresh
          </Button>
        }
      />

      {error ? (
        <Card>
          <ErrorState message={error} onRetry={load} />
        </Card>
      ) : loading && !stats ? (
        <Card>
          <LoadingState label="Loading dashboard…" />
        </Card>
      ) : stats ? (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Paid revenue"
              value={formatCurrency(stats.revenue?.paid)}
              hint="Captured payments, excluding cancelled and refunded orders."
              icon={CircleDollarSign}
              tone="amber"
            />
            <StatCard
              label="Total sales"
              value={formatCurrency(stats.revenue?.totalSales)}
              hint="All orders except cancelled and refunded."
              icon={TrendingUp}
            />
            <StatCard
              label="Orders"
              value={stats.orders?.total ?? 0}
              hint={`${stats.orders?.pending ?? 0} awaiting confirmation`}
              icon={ShoppingBag}
            />
            <StatCard
              label="Customers"
              value={stats.customers ?? 0}
              hint="Unique customer emails across guest orders."
              icon={Users}
            />
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Active products"
              value={stats.products?.active ?? 0}
              hint={`${stats.products?.lowStock ?? 0} at or below low-stock threshold`}
              icon={Glasses}
              tone="mist"
            />
            <StatCard
              label="Appointments today"
              value={stats.appointments?.today ?? 0}
              hint={`${stats.appointments?.upcoming ?? 0} upcoming in total`}
              icon={CalendarDays}
            />
            <StatCard
              label="Unread messages"
              value={stats.engagement?.unreadMessages ?? 0}
              hint="Contact form submissions with status NEW."
              icon={Mail}
              tone="clay"
            />
            <div className="flex flex-col justify-between rounded-2xl border border-solid border-ink-800 bg-ink-900 p-5 text-sand-50 shadow-panel">
              <div>
                <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-amber-400">
                  Quick actions
                </p>
                <p className="mt-2 text-sm leading-relaxed text-mist-200/80">
                  Jump straight into the work that keeps the clinic moving.
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  to="/admin/orders"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-sand-50 transition-colors hover:bg-white/15"
                >
                  Orders <ArrowUpRight className="size-3" />
                </Link>
                <Link
                  to="/admin/appointments"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-sand-50 transition-colors hover:bg-white/15"
                >
                  Appointments <ArrowUpRight className="size-3" />
                </Link>
                <Link
                  to="/admin/products"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-ink-950 transition-colors hover:bg-amber-400"
                >
                  Add product <ArrowUpRight className="size-3" />
                </Link>
              </div>
            </div>
          </section>

          <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Recent orders</CardTitle>
                  <CardDescription>The five most recent storefront purchases.</CardDescription>
                </div>
                <Link
                  to="/admin/orders"
                  className="text-xs font-bold text-amber-700 underline-offset-2 hover:underline"
                >
                  View all
                </Link>
              </CardHeader>
              {stats.recentOrders?.length ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Placed</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stats.recentOrders.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-semibold text-ink-900">
                          {order.orderNumber}
                        </TableCell>
                        <TableCell className="max-w-[12rem] truncate text-xs">
                          {order.customerName || order.customerEmail || "Guest"}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs text-ink-500">
                          {formatDate(order.createdAt)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge value={order.status} />
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {formatCurrency(order.total)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <CardContent>
                  <p className="py-8 text-center text-sm text-ink-500">No orders yet.</p>
                </CardContent>
              )}
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Upcoming appointments</CardTitle>
                  <CardDescription>Requested and confirmed visits.</CardDescription>
                </div>
                <Link
                  to="/admin/appointments"
                  className="text-xs font-bold text-amber-700 underline-offset-2 hover:underline"
                >
                  View all
                </Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {stats.recentAppointments?.length ? (
                  stats.recentAppointments.map((appointment) => (
                    <div
                      key={appointment.id}
                      className="rounded-xl border border-solid border-sand-200 bg-sand-50/60 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink-900">
                            {appointment.fullName}
                          </p>
                          <p className="truncate text-xs text-ink-500">
                            {appointment.service?.name ?? "Service"}
                          </p>
                        </div>
                        <StatusBadge value={appointment.status} />
                      </div>
                      <p className="mt-2 text-xs font-medium text-ink-600">
                        {formatDate(appointment.date)} · {formatTime(appointment.time)}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="py-8 text-center text-sm text-ink-500">
                    No upcoming appointments.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Top products</CardTitle>
                <CardDescription>Best sellers by units sold across all orders.</CardDescription>
              </div>
              <Link
                to="/admin/products"
                className="text-xs font-bold text-amber-700 underline-offset-2 hover:underline"
              >
                Manage catalog
              </Link>
            </CardHeader>
            {stats.topProducts?.length ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead className="text-right">Sold</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.topProducts.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell className="font-semibold text-ink-900">{product.name}</TableCell>
                      <TableCell className="text-xs text-ink-500">{product.sku}</TableCell>
                      <TableCell>{formatCurrency(product.price)}</TableCell>
                      <TableCell>
                        <span
                          className={
                            product.stock <= 5 ? "font-bold text-rose-600" : "text-ink-700"
                          }
                        >
                          {product.stock}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-semibold">{product.sold}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <CardContent>
                <p className="py-8 text-center text-sm text-ink-500">
                  Sales data will appear here once orders include products.
                </p>
              </CardContent>
            )}
          </Card>

          <p className="text-xs text-ink-400">
            Last refreshed {formatDateTime(new Date())}. Totals are recalculated by the API on
            every order.
          </p>
        </>
      ) : null}
    </div>
  );
}
