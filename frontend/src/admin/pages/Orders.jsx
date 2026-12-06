import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Eye, RefreshCw, RotateCcw, ShoppingBag } from "lucide-react";
import { adminOrdersApi } from "../../api/admin";
import { getErrorMessage } from "../../api/axiosClient";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  fullName,
  titleCase,
} from "../../lib/utils";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useResourceList } from "../hooks/useResourceList";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { FormField } from "../components/ui/form-field";
import { Pagination } from "../components/ui/pagination";
import { SearchInput } from "../components/ui/search-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { Textarea } from "../components/ui/input";

const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
];

const PAYMENT_STATUSES = ["PENDING", "PAID", "FAILED", "REFUNDED"];

const ORDER_TRANSITIONS = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "REFUNDED"],
  DELIVERED: ["REFUNDED"],
  CANCELLED: [],
  REFUNDED: [],
};

export default function Orders() {
  const { items, meta, filters, loading, error, refresh, updateFilters, setPage } =
    useResourceList(adminOrdersApi.list, { limit: 10 });

  const [search, setSearch] = useState(filters.search ?? "");
  const debouncedSearch = useDebouncedValue(search);

  const [openId, setOpenId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [statusDraft, setStatusDraft] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [paymentDraft, setPaymentDraft] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);

  useEffect(() => {
    const next = debouncedSearch.trim() || undefined;
    if ((filters.search || undefined) === next) return;
    updateFilters({ search: next });
  }, [debouncedSearch, filters.search, updateFilters]);

  useEffect(() => {
    if (!openId) return;
    let active = true;

    setDetailLoading(true);
    setDetailError("");
    adminOrdersApi
      .get(openId)
      .then((order) => {
        if (!active) return;
        setDetail(order);
        setStatusDraft("");
        setPaymentDraft(order.paymentStatus);
        setStatusNote("");
      })
      .catch((requestError) => {
        if (active) setDetailError(getErrorMessage(requestError, "Unable to load order."));
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });

    return () => {
      active = false;
    };
  }, [openId]);

  async function reloadDetail(id) {
    try {
      const order = await adminOrdersApi.get(id);
      setDetail(order);
      setPaymentDraft(order.paymentStatus);
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, "Unable to refresh order."));
    }
  }

  async function handleStatusUpdate(event) {
    event.preventDefault();
    if (!statusDraft) return;

    setSavingStatus(true);
    try {
      await adminOrdersApi.updateStatus(openId, {
        status: statusDraft,
        ...(statusNote.trim() ? { note: statusNote.trim() } : {}),
      });
      toast.success(`Order marked ${titleCase(statusDraft)}.`);
      setStatusDraft("");
      setStatusNote("");
      refresh();
      await reloadDetail(openId);
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, "Unable to update order status."));
    } finally {
      setSavingStatus(false);
    }
  }

  async function handlePaymentUpdate() {
    if (!paymentDraft || paymentDraft === detail?.paymentStatus) return;

    setSavingPayment(true);
    try {
      await adminOrdersApi.updatePayment(openId, { paymentStatus: paymentDraft });
      toast.success(`Payment marked ${titleCase(paymentDraft)}.`);
      refresh();
      await reloadDetail(openId);
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, "Unable to update payment status."));
    } finally {
      setSavingPayment(false);
    }
  }

  function resetFilters() {
    setSearch("");
    updateFilters({ search: undefined, status: undefined, paymentStatus: undefined });
  }

  const nextStatuses = detail ? ORDER_TRANSITIONS[detail.status] ?? [] : [];
  const hasFilters = Boolean(filters.search || filters.status || filters.paymentStatus);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operations"
        title="Orders"
        description="Confirm purchases, move orders through fulfilment, and reconcile payments."
        actions={
          <Button variant="outline" onClick={refresh} disabled={loading}>
            <RefreshCw className={loading ? "animate-spin" : undefined} />
            Refresh
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-solid border-sand-200 p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search order number, name, email, or phone…"
            className="lg:max-w-sm lg:flex-1"
          />

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={filters.status ?? "all"}
              onValueChange={(value) =>
                updateFilters({ status: value === "all" ? undefined : value })
              }
            >
              <SelectTrigger className="w-[9.5rem]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {ORDER_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {titleCase(status)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.paymentStatus ?? "all"}
              onValueChange={(value) =>
                updateFilters({ paymentStatus: value === "all" ? undefined : value })
              }
            >
              <SelectTrigger className="w-[10rem]">
                <SelectValue placeholder="Payment" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All payments</SelectItem>
                {PAYMENT_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {titleCase(status)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasFilters ? (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw />
                Reset
              </Button>
            ) : null}
          </div>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : loading && !items.length ? (
          <LoadingState label="Loading orders…" />
        ) : items.length ? (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Placed</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => setOpenId(order.id)}
                        className="font-semibold text-ink-900 underline-offset-2 hover:text-amber-700 hover:underline"
                      >
                        {order.orderNumber}
                      </button>
                    </TableCell>
                    <TableCell>
                      <p className="text-xs font-semibold text-ink-800">
                        {order.customerName || "Guest"}
                      </p>
                      <p className="max-w-[12rem] truncate text-[0.7rem] text-ink-500">
                        {order.customerEmail}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-ink-500">
                      {formatDate(order.createdAt)}
                    </TableCell>
                    <TableCell className="text-xs text-ink-600">
                      {order.items?.length ?? 0}
                    </TableCell>
                    <TableCell>
                      <StatusBadge value={order.status} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge value={order.paymentStatus} />
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(order.total)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setOpenId(order.id)}
                      >
                        <Eye />
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        ) : (
          <EmptyState
            icon={ShoppingBag}
            title={hasFilters ? "No orders match these filters" : "No orders yet"}
            description={
              hasFilters
                ? "Try a different status, payment state, or search term."
                : "Storefront orders will appear here as soon as customers check out."
            }
            action={
              hasFilters ? (
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Clear filters
                </Button>
              ) : null
            }
          />
        )}
      </Card>

      <Dialog
        open={Boolean(openId)}
        onOpenChange={(open) => {
          if (!open) {
            setOpenId(null);
            setDetail(null);
            setDetailError("");
          }
        }}
      >
        <DialogContent className="max-w-3xl">
          {detailLoading && !detail ? (
            <LoadingState label="Loading order…" />
          ) : detailError ? (
            <ErrorState message={detailError} onRetry={() => setOpenId(openId)} />
          ) : detail ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle>{detail.orderNumber}</DialogTitle>
                  <StatusBadge value={detail.status} />
                  <StatusBadge value={detail.paymentStatus} />
                </div>
                <DialogDescription>
                  Placed {formatDateTime(detail.createdAt)} ·{" "}
                  {titleCase(detail.paymentMethod)} payment
                  {detail.estimatedDelivery ? ` · ETA ${detail.estimatedDelivery}` : ""}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 sm:grid-cols-2">
                <InfoBlock title="Customer">
                  <p className="text-sm font-semibold text-ink-900">
                    {detail.customerName}
                  </p>
                  <p className="text-xs text-ink-500">
                    {detail.customerEmail}
                  </p>
                  <p className="text-xs text-ink-500">{detail.customerPhone}</p>
                </InfoBlock>
                <InfoBlock title="Shipping address">
                  <p className="text-sm text-ink-800">{detail.shippingAddress?.address}</p>
                  <p className="text-xs text-ink-500">
                    {[detail.shippingAddress?.city, detail.shippingAddress?.zip]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                  <p className="text-xs text-ink-500">{detail.shippingAddress?.country}</p>
                </InfoBlock>
              </div>

              {detail.paymentMethod === "CARD" ? (
                <div className="mt-4">
                  <InfoBlock title="Card payment (Paddle)">
                    <p className="text-sm text-ink-800">
                      {detail.paidAt
                        ? `Paid ${formatDateTime(detail.paidAt)}`
                        : "Not paid yet: the customer can pay from the confirmation or tracking page."}
                    </p>
                    {detail.paddleTransactionId ? (
                      <p className="break-all font-mono text-xs text-ink-500">
                        Transaction {detail.paddleTransactionId}
                      </p>
                    ) : null}
                  </InfoBlock>
                </div>
              ) : null}

              <div className="mt-4 overflow-hidden rounded-xl border border-solid border-sand-200">
                <Table className="min-w-[480px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead className="text-center">Qty</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {detail.items?.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <p className="text-sm font-semibold text-ink-900">{item.name}</p>
                          {item.colorway ? (
                            <p className="text-xs text-ink-500">{item.colorway}</p>
                          ) : null}
                        </TableCell>
                        <TableCell className="text-center text-sm">{item.qty}</TableCell>
                        <TableCell className="text-right text-sm">
                          {formatCurrency(item.price)}
                        </TableCell>
                        <TableCell className="text-right text-sm font-semibold">
                          {formatCurrency(Number(item.price) * item.qty)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:justify-between">
                <div className="space-y-1 text-xs text-ink-500">
                  {detail.notes ? (
                    <p>
                      <span className="font-bold text-ink-700">Notes:</span> {detail.notes}
                    </p>
                  ) : null}
                  {detail.promoCode ? (
                    <p>
                      <span className="font-bold text-ink-700">Promo:</span> {detail.promoCode}
                    </p>
                  ) : null}
                </div>
                <dl className="w-full max-w-xs space-y-1.5 text-sm sm:w-64">
                  <TotalRow label="Subtotal" value={detail.subtotal} />
                  {Number(detail.discount) > 0 ? (
                    <TotalRow label="Discount" value={-Number(detail.discount)} />
                  ) : null}
                  <TotalRow label="Shipping" value={detail.shipping} />
                  {Number(detail.tax) > 0 ? <TotalRow label="Tax" value={detail.tax} /> : null}
                  <div className="flex items-center justify-between border-t border-solid border-sand-200 pt-2 font-bold text-ink-900">
                    <dt>Total</dt>
                    <dd>{formatCurrency(detail.total)}</dd>
                  </div>
                </dl>
              </div>

              {detail.statusHistory?.length ? (
                <div className="mt-5">
                  <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-ink-500">
                    Status history
                  </p>
                  <ol className="mt-2 space-y-2 border-l border-solid border-sand-200 pl-4">
                    {detail.statusHistory.map((entry) => (
                      <li key={entry.id} className="relative">
                        <span className="absolute -left-[1.35rem] top-1.5 size-2 rounded-full bg-amber-500" />
                        <p className="text-xs font-semibold text-ink-800">
                          {titleCase(entry.status)}
                          <span className="ml-2 font-normal text-ink-400">
                            {formatDateTime(entry.createdAt)}
                          </span>
                        </p>
                        {entry.note ? (
                          <p className="text-xs text-ink-500">{entry.note}</p>
                        ) : null}
                        {entry.changedBy ? (
                          <p className="text-[0.68rem] text-ink-400">
                            by {fullName(entry.changedBy)}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                </div>
              ) : null}

              <div className="mt-5 grid gap-4 rounded-xl border border-solid border-sand-200 bg-sand-50/60 p-4 sm:grid-cols-2">
                <form onSubmit={handleStatusUpdate} className="space-y-2.5">
                  <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-ink-500">
                    Update status
                  </p>
                  {nextStatuses.length ? (
                    <>
                      <Select value={statusDraft} onValueChange={setStatusDraft}>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose next status" />
                        </SelectTrigger>
                        <SelectContent>
                          {nextStatuses.map((status) => (
                            <SelectItem key={status} value={status}>
                              {titleCase(status)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Textarea
                        rows={2}
                        placeholder="Optional note — the customer sees it when tracking (e.g. courier + tracking number)"
                        value={statusNote}
                        onChange={(event) => setStatusNote(event.target.value)}
                      />
                      <Button type="submit" size="sm" disabled={!statusDraft || savingStatus}>
                        {savingStatus ? "Saving…" : "Apply status"}
                      </Button>
                    </>
                  ) : (
                    <p className="text-xs text-ink-500">
                      This order is in a final state and cannot move further.
                    </p>
                  )}
                </form>

                <div className="space-y-2.5">
                  <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-ink-500">
                    Payment status
                  </p>
                  <Select value={paymentDraft} onValueChange={setPaymentDraft}>
                    <SelectTrigger>
                      <SelectValue placeholder="Payment status" />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_STATUSES.map((status) => (
                        <SelectItem key={status} value={status}>
                          {titleCase(status)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handlePaymentUpdate}
                    disabled={savingPayment || paymentDraft === detail.paymentStatus}
                  >
                    {savingPayment ? "Saving…" : "Update payment"}
                  </Button>
                  <p className="text-[0.68rem] text-ink-400">
                    Payment status changes do not move stock or order status.
                  </p>
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InfoBlock({ title, children }) {
  return (
    <div className="rounded-xl border border-solid border-sand-200 bg-sand-50/60 p-3.5">
      <p className="mb-1.5 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-ink-500">
        {title}
      </p>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function TotalRow({ label, value }) {
  return (
    <div className="flex items-center justify-between text-ink-600">
      <dt>{label}</dt>
      <dd>{formatCurrency(value)}</dd>
    </div>
  );
}
