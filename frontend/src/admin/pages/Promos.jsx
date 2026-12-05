import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Plus, RefreshCw, TicketPercent, Trash2 } from "lucide-react";
import { adminPromosApi } from "../../api/admin";
import { getErrorMessage, getFieldErrors } from "../../api/axiosClient";
import { formatCurrency, formatDate, formatNumber, toDateTimeInput } from "../../lib/utils";
import { useResourceList } from "../hooks/useResourceList";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { FormField } from "../components/ui/form-field";
import { Input } from "../components/ui/input";
import { SearchInput } from "../components/ui/search-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/states";
import { Switch } from "../components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";

const EMPTY_FORM = {
  code: "",
  description: "",
  type: "PERCENTAGE",
  value: "",
  minSubtotal: "0",
  maxDiscount: "",
  startsAt: "",
  expiresAt: "",
  usageLimit: "",
  isActive: true,
};

const STATE_TONES = {
  Active: "success",
  Scheduled: "info",
  Expired: "outline",
  "Used up": "outline",
  Inactive: "neutral",
};

/** Whether a promo can be used right now, from the shopper's point of view. */
function promoState(promo, now = Date.now()) {
  if (!promo.isActive) return "Inactive";
  if (promo.startsAt && new Date(promo.startsAt).getTime() > now) return "Scheduled";
  if (promo.expiresAt && new Date(promo.expiresAt).getTime() < now) return "Expired";
  if (promo.usageLimit != null && promo.usedCount >= promo.usageLimit) return "Used up";
  return "Active";
}

function formatValue(promo) {
  return promo.type === "PERCENTAGE"
    ? `${Number(promo.value)}% off`
    : `${formatCurrency(promo.value)} off`;
}

const text = (value) => (value === null || value === undefined ? "" : String(value));

function toForm(promo) {
  if (!promo) return { ...EMPTY_FORM };
  return {
    code: promo.code ?? "",
    description: promo.description ?? "",
    type: promo.type ?? "PERCENTAGE",
    value: text(promo.value),
    minSubtotal: text(promo.minSubtotal ?? 0),
    maxDiscount: text(promo.maxDiscount),
    startsAt: toDateTimeInput(promo.startsAt),
    expiresAt: toDateTimeInput(promo.expiresAt),
    usageLimit: text(promo.usageLimit),
    isActive: promo.isActive !== false,
  };
}

function validate(form) {
  const errors = {};
  const code = form.code.trim();
  if (code.length < 2) errors.code = "Use at least 2 characters";
  else if (!/^[A-Za-z0-9_-]+$/.test(code)) errors.code = "Letters, numbers, - and _ only";

  const value = Number(form.value);
  if (form.value === "" || !Number.isFinite(value) || value <= 0) {
    errors.value = "Must be greater than 0";
  } else if (form.type === "PERCENTAGE" && value > 100) {
    errors.value = "A percentage can’t exceed 100";
  }

  const minSubtotal = Number(form.minSubtotal || 0);
  if (!Number.isFinite(minSubtotal) || minSubtotal < 0) errors.minSubtotal = "Must be 0 or more";

  if (form.maxDiscount !== "") {
    const maxDiscount = Number(form.maxDiscount);
    if (!Number.isFinite(maxDiscount) || maxDiscount <= 0) errors.maxDiscount = "Must be greater than 0";
  }

  if (form.usageLimit !== "") {
    const limit = Number(form.usageLimit);
    if (!Number.isInteger(limit) || limit <= 0) errors.usageLimit = "Enter a whole number above 0";
  }

  if (form.startsAt && form.expiresAt && new Date(form.expiresAt) <= new Date(form.startsAt)) {
    errors.expiresAt = "Must be after the start date";
  }

  return errors;
}

/** Optional fields are sent as null when cleared on edit so the limit is removed. */
function buildPayload(form, original) {
  const optional = (value, convert) => {
    if (value === "") return original ? null : undefined;
    return convert(value);
  };
  const isoDate = (value) => new Date(value).toISOString();

  const payload = {
    code: form.code.trim().toUpperCase(),
    type: form.type,
    value: Number(form.value),
    minSubtotal: Number(form.minSubtotal || 0),
    isActive: form.isActive,
    description: optional(form.description.trim(), (value) => value),
    // Fixed-amount codes have no cap; clear any old one.
    maxDiscount:
      form.type === "FIXED"
        ? original?.maxDiscount != null
          ? null
          : undefined
        : optional(form.maxDiscount, Number),
    startsAt: optional(form.startsAt, isoDate),
    expiresAt: optional(form.expiresAt, isoDate),
    usageLimit: optional(form.usageLimit, Number),
  };

  return Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== undefined));
}

export default function Promos() {
  const { items, loading, error, refresh } = useResourceList(adminPromosApi.list);

  const [search, setSearch] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (promo) =>
        promo.code?.toLowerCase().includes(term) ||
        promo.description?.toLowerCase().includes(term)
    );
  }, [items, search]);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setFieldErrors({});
    setEditorOpen(true);
  }

  function openEdit(promo) {
    setEditing(promo);
    setForm(toForm(promo));
    setFieldErrors({});
    setEditorOpen(true);
  }

  function closeEditor() {
    setEditorOpen(false);
    setEditing(null);
    setFieldErrors({});
  }

  function setField(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((previous) => {
        const next = { ...previous };
        delete next[field];
        return next;
      });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = validate(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setSaving(true);
    try {
      const payload = buildPayload(form, editing);
      if (editing) {
        await adminPromosApi.update(editing.id, payload);
        toast.success("Promo code updated.");
      } else {
        await adminPromosApi.create(payload);
        toast.success("Promo code created.");
      }
      closeEditor();
      refresh();
    } catch (requestError) {
      setFieldErrors(getFieldErrors(requestError));
      toast.error(getErrorMessage(requestError, "Unable to save promo code."));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(promo, isActive) {
    setTogglingId(promo.id);
    try {
      await adminPromosApi.update(promo.id, { isActive });
      toast.success(`${promo.code} is now ${isActive ? "active" : "off"}.`);
      refresh();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, "Unable to update promo code."));
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const result = await adminPromosApi.remove(deleteTarget.id);
      toast.success(result?.message || "Promo code deleted.");
      refresh();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, "Unable to delete promo code."));
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Marketing"
        title="Promo codes"
        description="Discount codes shoppers can enter in the cart. Totals are always re-checked at checkout."
        actions={
          <>
            <Button variant="outline" onClick={refresh} disabled={loading}>
              <RefreshCw className={loading ? "animate-spin" : undefined} />
              Refresh
            </Button>
            <Button variant="accent" onClick={openCreate}>
              <Plus />
              New promo code
            </Button>
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-solid border-sand-200 p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search codes…"
            className="lg:max-w-sm lg:flex-1"
          />
        </div>

        {error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : loading && !items.length ? (
          <LoadingState label="Loading promo codes…" />
        ) : visible.length ? (
          <Table className="min-w-[880px]">
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Discount</TableHead>
                <TableHead>Conditions</TableHead>
                <TableHead>Valid</TableHead>
                <TableHead className="text-right">Used</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((promo) => {
                const state = promoState(promo);
                const conditions = [
                  Number(promo.minSubtotal) > 0 ? `Min ${formatCurrency(promo.minSubtotal)}` : null,
                  promo.maxDiscount != null ? `Max ${formatCurrency(promo.maxDiscount)}` : null,
                ].filter(Boolean);
                return (
                  <TableRow key={promo.id}>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => openEdit(promo)}
                        className="font-mono text-sm font-bold text-ink-900 underline-offset-2 hover:text-amber-700 hover:underline"
                      >
                        {promo.code}
                      </button>
                      {promo.description ? (
                        <p className="max-w-[14rem] truncate text-[0.7rem] text-ink-500">
                          {promo.description}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm font-semibold">
                      {formatValue(promo)}
                    </TableCell>
                    <TableCell className="text-xs text-ink-600">
                      {conditions.length ? conditions.join(" · ") : "None"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-ink-600">
                      {promo.startsAt || promo.expiresAt
                        ? `${promo.startsAt ? formatDate(promo.startsAt) : "Now"} → ${
                            promo.expiresAt ? formatDate(promo.expiresAt) : "No end"
                          }`
                        : "Always"}
                    </TableCell>
                    <TableCell className="text-right text-xs">
                      {formatNumber(promo.usedCount ?? 0)}
                      {promo.usageLimit != null ? ` / ${formatNumber(promo.usageLimit)}` : ""}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={promo.isActive !== false}
                          disabled={togglingId === promo.id}
                          onCheckedChange={(value) => toggleActive(promo, value)}
                          aria-label={`${promo.code} active`}
                        />
                        <Badge tone={STATE_TONES[state]}>{state}</Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => openEdit(promo)}>
                          <Pencil />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="iconSm"
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          onClick={() => setDeleteTarget(promo)}
                          aria-label={`Delete ${promo.code}`}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <EmptyState
            icon={TicketPercent}
            title={search ? "No codes match your search" : "No promo codes yet"}
            description={search ? "Try a different code." : "Create a code to offer shoppers a discount."}
            action={
              search ? (
                <Button variant="outline" size="sm" onClick={() => setSearch("")}>
                  Clear search
                </Button>
              ) : (
                <Button variant="accent" size="sm" onClick={openCreate}>
                  <Plus />
                  New promo code
                </Button>
              )
            }
          />
        )}
      </Card>

      <Dialog
        open={editorOpen}
        onOpenChange={(open) => {
          if (!open && !saving) closeEditor();
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.code}` : "New promo code"}</DialogTitle>
            <DialogDescription>
              {editing
                ? `Used ${formatNumber(editing.usedCount ?? 0)} time${editing.usedCount === 1 ? "" : "s"} so far.`
                : "Codes are case-insensitive for shoppers and saved in capitals."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Code" htmlFor="promo-code" required error={fieldErrors.code}>
                <Input
                  id="promo-code"
                  value={form.code}
                  maxLength={50}
                  className="font-mono uppercase"
                  placeholder="SUMMER15"
                  onChange={(event) => setField("code", event.target.value.toUpperCase())}
                />
              </FormField>
              <FormField label="Description" htmlFor="promo-description" hint="Shown to shoppers when applied." error={fieldErrors.description}>
                <Input
                  id="promo-description"
                  value={form.description}
                  maxLength={300}
                  placeholder="15% off your order"
                  onChange={(event) => setField("description", event.target.value)}
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="Type" required error={fieldErrors.type}>
                <Select value={form.type} onValueChange={(value) => setField("type", value)}>
                  <SelectTrigger aria-label="Discount type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENTAGE">Percentage</SelectItem>
                    <SelectItem value="FIXED">Fixed amount</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
              <FormField
                label={form.type === "PERCENTAGE" ? "Percent off" : "Amount off (USD)"}
                htmlFor="promo-value"
                required
                error={fieldErrors.value}
              >
                <Input
                  id="promo-value"
                  type="number"
                  min="0"
                  step={form.type === "PERCENTAGE" ? "1" : "0.01"}
                  value={form.value}
                  onChange={(event) => setField("value", event.target.value)}
                />
              </FormField>
              <FormField label="Minimum subtotal" htmlFor="promo-min" error={fieldErrors.minSubtotal}>
                <Input
                  id="promo-min"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.minSubtotal}
                  onChange={(event) => setField("minSubtotal", event.target.value)}
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {form.type === "PERCENTAGE" ? (
                <FormField
                  label="Maximum discount (USD)"
                  htmlFor="promo-max"
                  hint="Leave blank for no cap."
                  error={fieldErrors.maxDiscount}
                >
                  <Input
                    id="promo-max"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.maxDiscount}
                    onChange={(event) => setField("maxDiscount", event.target.value)}
                  />
                </FormField>
              ) : null}
              <FormField
                label="Usage limit"
                htmlFor="promo-limit"
                hint="Total uses across all shoppers. Blank = unlimited."
                error={fieldErrors.usageLimit}
              >
                <Input
                  id="promo-limit"
                  type="number"
                  min="1"
                  step="1"
                  value={form.usageLimit}
                  onChange={(event) => setField("usageLimit", event.target.value)}
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Starts" htmlFor="promo-starts" hint="Blank = immediately." error={fieldErrors.startsAt}>
                <Input
                  id="promo-starts"
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(event) => setField("startsAt", event.target.value)}
                />
              </FormField>
              <FormField label="Expires" htmlFor="promo-expires" hint="Blank = never." error={fieldErrors.expiresAt}>
                <Input
                  id="promo-expires"
                  type="datetime-local"
                  value={form.expiresAt}
                  onChange={(event) => setField("expiresAt", event.target.value)}
                />
              </FormField>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-solid border-sand-200 bg-sand-50/60 p-3">
              <div>
                <p className="text-sm font-semibold text-ink-900">Active</p>
                <p className="text-xs text-ink-500">Turn off to stop the code working without deleting it.</p>
              </div>
              <Switch
                checked={form.isActive}
                onCheckedChange={(value) => setField("isActive", value)}
                aria-label="Active"
              />
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={closeEditor} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : editing ? "Save changes" : "Create code"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete this promo code?"
        description={
          deleteTarget
            ? deleteTarget.usedCount > 0
              ? `${deleteTarget.code} has been used on orders, so it will be turned off instead of deleted to keep order history intact.`
              : `${deleteTarget.code} will be permanently removed.`
            : undefined
        }
        confirmLabel={deleteTarget?.usedCount > 0 ? "Turn off code" : "Delete code"}
        onConfirm={handleDelete}
      />
    </div>
  );
}
