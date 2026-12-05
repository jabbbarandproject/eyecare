import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Plus, RefreshCw, Stethoscope, Trash2 } from "lucide-react";
import { adminServicesApi } from "../../api/admin";
import { getErrorMessage, getFieldErrors } from "../../api/axiosClient";
import { formatCurrency, formatNumber } from "../../lib/utils";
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
import { Input, Textarea } from "../components/ui/input";
import { SearchInput } from "../components/ui/search-input";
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
  name: "",
  slug: "",
  icon: "",
  shortBlurb: "",
  description: "",
  duration: "",
  priceFrom: "",
  sortOrder: "0",
  isActive: true,
};

function appointmentCount(service) {
  const value = service?._count?.appointments;
  return typeof value === "number" ? value : null;
}

function toForm(service) {
  if (!service) return { ...EMPTY_FORM };
  return {
    name: service.name ?? "",
    slug: service.slug ?? "",
    icon: service.icon ?? "",
    shortBlurb: service.shortBlurb ?? "",
    description: service.description ?? "",
    duration: service.duration ?? "",
    priceFrom: service.priceFrom == null ? "" : String(service.priceFrom),
    sortOrder: String(service.sortOrder ?? 0),
    isActive: service.isActive !== false,
  };
}

function validate(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = "Name is required";
  if (!form.shortBlurb.trim()) errors.shortBlurb = "Short blurb is required";
  if (!form.description.trim()) errors.description = "Description is required";
  if (!form.duration.trim()) errors.duration = "Duration is required";
  const price = Number(form.priceFrom);
  if (form.priceFrom === "" || !Number.isFinite(price) || price < 0) {
    errors.priceFrom = "Enter a price of 0 or more";
  }
  const sortOrder = Number(form.sortOrder);
  if (form.sortOrder === "" || !Number.isInteger(sortOrder) || sortOrder < 0) {
    errors.sortOrder = "Enter a whole number (0 or more)";
  }
  if ([...form.icon.trim()].length > 4) errors.icon = "Use a single emoji";
  return errors;
}

function buildPayload(form, original) {
  const payload = {
    name: form.name.trim(),
    shortBlurb: form.shortBlurb.trim(),
    description: form.description.trim(),
    duration: form.duration.trim(),
    priceFrom: Number(form.priceFrom),
    sortOrder: Number(form.sortOrder),
    isActive: form.isActive,
  };
  if (form.slug.trim()) payload.slug = form.slug.trim();
  const icon = form.icon.trim();
  if (icon || original) payload.icon = icon;
  return payload;
}

export default function Services() {
  const { items, loading, error, refresh } = useResourceList(adminServicesApi.list);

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
    const list = [...items].sort(
      (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name)
    );
    if (!term) return list;
    return list.filter(
      (service) =>
        service.name?.toLowerCase().includes(term) ||
        service.shortBlurb?.toLowerCase().includes(term)
    );
  }, [items, search]);

  function openCreate() {
    setEditing(null);
    const nextSort = items.reduce((max, service) => Math.max(max, service.sortOrder ?? 0), -1) + 1;
    setForm({ ...EMPTY_FORM, sortOrder: String(Math.max(0, nextSort)) });
    setFieldErrors({});
    setEditorOpen(true);
  }

  function openEdit(service) {
    setEditing(service);
    setForm(toForm(service));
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
        await adminServicesApi.update(editing.id, payload);
        toast.success("Service updated.");
      } else {
        await adminServicesApi.create(payload);
        toast.success("Service created.");
      }
      closeEditor();
      refresh();
    } catch (requestError) {
      setFieldErrors(getFieldErrors(requestError));
      toast.error(getErrorMessage(requestError, "Unable to save service."));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(service, isActive) {
    setTogglingId(service.id);
    try {
      await adminServicesApi.update(service.id, { isActive });
      toast.success(`${service.name} is now ${isActive ? "bookable" : "hidden"}.`);
      refresh();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, "Unable to update service."));
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const result = await adminServicesApi.remove(deleteTarget.id);
      toast.success(result?.message || "Service deleted.");
      refresh();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, "Unable to delete service."));
    }
  }

  const deleteCount = appointmentCount(deleteTarget);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Clinic"
        title="Services"
        description="Eye-care services patients can book. Inactive services are hidden from the storefront and booking form."
        actions={
          <>
            <Button variant="outline" onClick={refresh} disabled={loading}>
              <RefreshCw className={loading ? "animate-spin" : undefined} />
              Refresh
            </Button>
            <Button variant="accent" onClick={openCreate}>
              <Plus />
              New service
            </Button>
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-solid border-sand-200 p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search services…"
            className="lg:max-w-sm lg:flex-1"
          />
        </div>

        {error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : loading && !items.length ? (
          <LoadingState label="Loading services…" />
        ) : visible.length ? (
          <Table className="min-w-[820px]">
            <TableHeader>
              <TableRow>
                <TableHead>Service</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead className="text-right">From</TableHead>
                <TableHead className="text-right">Bookings</TableHead>
                <TableHead className="text-center">Sort</TableHead>
                <TableHead>Active</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((service) => {
                const count = appointmentCount(service);
                return (
                  <TableRow key={service.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-mist-100 text-lg">
                          {service.icon || <Stethoscope className="size-4 text-ink-500" />}
                        </span>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => openEdit(service)}
                            className="block max-w-[16rem] truncate text-left font-semibold text-ink-900 underline-offset-2 hover:text-amber-700 hover:underline"
                          >
                            {service.name}
                          </button>
                          <p className="max-w-[18rem] truncate text-[0.7rem] text-ink-500">
                            {service.shortBlurb}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-ink-600">
                      {service.duration}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(service.priceFrom)}
                    </TableCell>
                    <TableCell className="text-right text-xs">
                      {count === null ? "—" : formatNumber(count)}
                    </TableCell>
                    <TableCell className="text-center text-xs text-ink-600">
                      {service.sortOrder ?? 0}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={service.isActive !== false}
                          disabled={togglingId === service.id}
                          onCheckedChange={(value) => toggleActive(service, value)}
                          aria-label={`${service.name} active`}
                        />
                        {service.isActive === false ? <Badge tone="outline">Hidden</Badge> : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => openEdit(service)}>
                          <Pencil />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="iconSm"
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          onClick={() => setDeleteTarget(service)}
                          aria-label={`Delete ${service.name}`}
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
            icon={Stethoscope}
            title={search ? "No services match your search" : "No services yet"}
            description={search ? "Try a different name." : "Add the exams and treatments patients can book."}
            action={
              search ? (
                <Button variant="outline" size="sm" onClick={() => setSearch("")}>
                  Clear search
                </Button>
              ) : (
                <Button variant="accent" size="sm" onClick={openCreate}>
                  <Plus />
                  New service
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
            <DialogTitle>{editing ? "Edit service" : "New service"}</DialogTitle>
            <DialogDescription>
              {editing ? `Update ${editing.name}.` : "Shown on the Services page and in the booking form."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[6rem_1fr]">
              <FormField label="Icon" htmlFor="service-icon" hint="An emoji" error={fieldErrors.icon}>
                <Input
                  id="service-icon"
                  value={form.icon}
                  maxLength={20}
                  className="text-center text-lg"
                  placeholder="👁️"
                  onChange={(event) => setField("icon", event.target.value)}
                />
              </FormField>
              <FormField label="Name" htmlFor="service-name" required error={fieldErrors.name}>
                <Input
                  id="service-name"
                  value={form.name}
                  maxLength={160}
                  onChange={(event) => setField("name", event.target.value)}
                />
              </FormField>
            </div>

            <FormField label="Short blurb" htmlFor="service-blurb" required hint="One line shown on service cards." error={fieldErrors.shortBlurb}>
              <Input
                id="service-blurb"
                value={form.shortBlurb}
                maxLength={300}
                onChange={(event) => setField("shortBlurb", event.target.value)}
              />
            </FormField>

            <FormField label="Description" htmlFor="service-description" required error={fieldErrors.description}>
              <Textarea
                id="service-description"
                rows={4}
                value={form.description}
                maxLength={5000}
                onChange={(event) => setField("description", event.target.value)}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="Duration" htmlFor="service-duration" required hint="e.g. 45 min" error={fieldErrors.duration}>
                <Input
                  id="service-duration"
                  value={form.duration}
                  maxLength={60}
                  onChange={(event) => setField("duration", event.target.value)}
                />
              </FormField>
              <FormField label="Price from (USD)" htmlFor="service-price" required error={fieldErrors.priceFrom}>
                <Input
                  id="service-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.priceFrom}
                  onChange={(event) => setField("priceFrom", event.target.value)}
                />
              </FormField>
              <FormField label="Sort order" htmlFor="service-sort" hint="Lower shows first." error={fieldErrors.sortOrder}>
                <Input
                  id="service-sort"
                  type="number"
                  min="0"
                  step="1"
                  value={form.sortOrder}
                  onChange={(event) => setField("sortOrder", event.target.value)}
                />
              </FormField>
            </div>

            <FormField label="Slug" htmlFor="service-slug" hint="Leave blank to generate from the name." error={fieldErrors.slug}>
              <Input
                id="service-slug"
                value={form.slug}
                maxLength={160}
                onChange={(event) => setField("slug", event.target.value)}
              />
            </FormField>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-solid border-sand-200 bg-sand-50/60 p-3">
              <div>
                <p className="text-sm font-semibold text-ink-900">Active</p>
                <p className="text-xs text-ink-500">Inactive services can’t be booked.</p>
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
                {saving ? "Saving…" : editing ? "Save changes" : "Create service"}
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
        title="Delete this service?"
        description={
          deleteTarget
            ? deleteCount
              ? `"${deleteTarget.name}" has ${deleteCount} booking${deleteCount === 1 ? "" : "s"}, so it will be deactivated instead of deleted to keep appointment history intact.`
              : `"${deleteTarget.name}" will be permanently removed.`
            : undefined
        }
        confirmLabel={deleteCount ? "Deactivate service" : "Delete service"}
        onConfirm={handleDelete}
      />
    </div>
  );
}
