import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { CalendarDays, Eye, Mail, Phone, RefreshCw, RotateCcw } from "lucide-react";
import { adminAppointmentsApi } from "../../api/admin";
import { getErrorMessage } from "../../api/axiosClient";
import { formatCurrency, formatDateTime, formatTime, titleCase } from "../../lib/utils";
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
import { Input, Textarea } from "../components/ui/input";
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

const STATUSES = ["REQUESTED", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"];

/** Mirrors the backend's allowed appointment transitions. */
const TRANSITIONS = {
  REQUESTED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "CANCELLED", "NO_SHOW"],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

const ACTION_LABELS = {
  CONFIRMED: "Confirm",
  COMPLETED: "Mark completed",
  CANCELLED: "Cancel",
  NO_SHOW: "Mark no-show",
};

/** Appointment dates are stored as calendar dates (UTC midnight): format them in UTC. */
function formatVisitDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function Appointments() {
  const { items, meta, filters, loading, error, refresh, updateFilters, setPage } =
    useResourceList(adminAppointmentsApi.list, { limit: 10 });

  const [search, setSearch] = useState(filters.search ?? "");
  const debouncedSearch = useDebouncedValue(search);

  const [openId, setOpenId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [note, setNote] = useState("");
  const [savingStatus, setSavingStatus] = useState(null);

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
    adminAppointmentsApi
      .get(openId)
      .then((appointment) => {
        if (!active) return;
        setDetail(appointment);
        setNote("");
      })
      .catch((requestError) => {
        if (active) setDetailError(getErrorMessage(requestError, "Unable to load appointment."));
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });

    return () => {
      active = false;
    };
  }, [openId]);

  function closeDetail() {
    setOpenId(null);
    setDetail(null);
    setDetailError("");
    setNote("");
  }

  async function changeStatus(status) {
    if (!detail) return;
    setSavingStatus(status);
    try {
      const updated = await adminAppointmentsApi.updateStatus(detail.id, {
        status,
        note: note.trim() || undefined,
      });
      setDetail(updated);
      setNote("");
      toast.success(`Appointment ${titleCase(status).toLowerCase()}.`);
      refresh();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, "Unable to update the appointment."));
    } finally {
      setSavingStatus(null);
    }
  }

  const hasFilters = Boolean(filters.search || filters.status || filters.from || filters.to);

  function resetFilters() {
    setSearch("");
    updateFilters({ search: undefined, status: undefined, from: undefined, to: undefined });
  }

  const nextStatuses = detail ? TRANSITIONS[detail.status] ?? [] : [];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operations"
        title="Appointments"
        description="Confirm booking requests, keep track of upcoming visits, and record the outcome."
        actions={
          <Button variant="outline" onClick={refresh} disabled={loading}>
            <RefreshCw className={loading ? "animate-spin" : undefined} />
            Refresh
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-solid border-sand-200 p-4 xl:flex-row xl:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search reference, name, email, or phone…"
            className="xl:max-w-sm xl:flex-1"
          />

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={filters.status ?? "all"}
              onValueChange={(value) => updateFilters({ status: value === "all" ? undefined : value })}
            >
              <SelectTrigger className="w-[10rem]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {titleCase(status)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex items-center gap-1.5 text-xs text-ink-500">
              <Input
                type="date"
                aria-label="From date"
                className="w-[9.5rem]"
                value={filters.from ?? ""}
                onChange={(event) => updateFilters({ from: event.target.value || undefined })}
              />
              <span>to</span>
              <Input
                type="date"
                aria-label="To date"
                className="w-[9.5rem]"
                value={filters.to ?? ""}
                onChange={(event) => updateFilters({ to: event.target.value || undefined })}
              />
            </div>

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
          <LoadingState label="Loading appointments…" />
        ) : items.length ? (
          <>
            <Table className="min-w-[820px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Visit</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Doctor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((appointment) => (
                  <TableRow key={appointment.id}>
                    <TableCell className="whitespace-nowrap">
                      <p className="text-xs font-semibold text-ink-900">
                        {formatVisitDate(appointment.date)}
                      </p>
                      <p className="text-[0.7rem] text-ink-500">
                        {formatTime(appointment.time)} · {appointment.reference}
                      </p>
                    </TableCell>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => setOpenId(appointment.id)}
                        className="block max-w-[12rem] truncate text-left text-xs font-semibold text-ink-900 underline-offset-2 hover:text-amber-700 hover:underline"
                      >
                        {appointment.fullName}
                      </button>
                      <p className="max-w-[12rem] truncate text-[0.7rem] text-ink-500">
                        {appointment.phone}
                      </p>
                    </TableCell>
                    <TableCell className="max-w-[12rem] truncate text-xs text-ink-700">
                      {appointment.service?.name ?? "—"}
                    </TableCell>
                    <TableCell className="max-w-[10rem] truncate text-xs text-ink-700">
                      {appointment.doctor?.name ?? "Any available"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge value={appointment.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => setOpenId(appointment.id)}>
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
            icon={CalendarDays}
            title={hasFilters ? "No appointments match these filters" : "No appointments yet"}
            description={
              hasFilters
                ? "Try a different status, date range, or search term."
                : "Bookings made on the storefront will appear here."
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
          if (!open && !savingStatus) closeDetail();
        }}
      >
        <DialogContent className="max-w-2xl">
          {detailLoading && !detail ? (
            <LoadingState label="Loading appointment…" />
          ) : detailError ? (
            <ErrorState message={detailError} />
          ) : detail ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle>{detail.reference}</DialogTitle>
                  <StatusBadge value={detail.status} />
                </div>
                <DialogDescription>
                  {formatVisitDate(detail.date)} at {formatTime(detail.time)} · requested{" "}
                  {formatDateTime(detail.createdAt)}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 sm:grid-cols-2">
                <InfoBlock title="Patient">
                  <p className="text-sm font-semibold text-ink-900">{detail.fullName}</p>
                  <a
                    href={`mailto:${detail.email}`}
                    className="flex items-center gap-1.5 text-xs text-ink-600 hover:text-amber-700"
                  >
                    <Mail className="size-3.5" />
                    {detail.email}
                  </a>
                  <a
                    href={`tel:${detail.phone}`}
                    className="flex items-center gap-1.5 text-xs text-ink-600 hover:text-amber-700"
                  >
                    <Phone className="size-3.5" />
                    {detail.phone}
                  </a>
                </InfoBlock>
                <InfoBlock title="Visit">
                  <p className="text-sm font-semibold text-ink-900">{detail.service?.name ?? "—"}</p>
                  <p className="text-xs text-ink-500">
                    {[
                      detail.service?.duration,
                      detail.service?.priceFrom != null
                        ? `from ${formatCurrency(detail.service.priceFrom)}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="text-xs text-ink-500">
                    {detail.doctor
                      ? `${detail.doctor.name}${detail.doctor.title ? ` — ${detail.doctor.title}` : ""}`
                      : "Any available doctor"}
                  </p>
                </InfoBlock>
              </div>

              {detail.reason || detail.notes ? (
                <div className="space-y-2 rounded-xl border border-solid border-sand-200 bg-sand-50/60 p-3 text-xs text-ink-700">
                  {detail.reason ? (
                    <p>
                      <span className="font-bold text-ink-800">Reason:</span> {detail.reason}
                    </p>
                  ) : null}
                  {detail.notes ? (
                    <p className="whitespace-pre-line">
                      <span className="font-bold text-ink-800">Notes:</span> {detail.notes}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {nextStatuses.length ? (
                <div className="space-y-3 rounded-xl border border-solid border-sand-200 p-4">
                  <FormField
                    label="Note (optional)"
                    htmlFor="appointment-note"
                    hint="Added to the appointment notes with the status change."
                  >
                    <Textarea
                      id="appointment-note"
                      rows={2}
                      maxLength={500}
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                    />
                  </FormField>
                  <div className="flex flex-wrap gap-2">
                    {nextStatuses.map((status) => (
                      <Button
                        key={status}
                        size="sm"
                        variant={
                          status === "CANCELLED" || status === "NO_SHOW" ? "outline" : "default"
                        }
                        className={
                          status === "CANCELLED"
                            ? "text-rose-700 hover:border-rose-300 hover:bg-rose-50"
                            : undefined
                        }
                        disabled={Boolean(savingStatus)}
                        onClick={() => changeStatus(status)}
                      >
                        {savingStatus === status ? "Saving…" : ACTION_LABELS[status] ?? titleCase(status)}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-ink-500">
                  This appointment is {titleCase(detail.status).toLowerCase()}; its status can no
                  longer change.
                </p>
              )}
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InfoBlock({ title, children }) {
  return (
    <div className="space-y-1 rounded-xl border border-solid border-sand-200 p-3">
      <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-ink-500">{title}</p>
      {children}
    </div>
  );
}
