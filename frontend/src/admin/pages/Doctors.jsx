import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Plus, RefreshCw, Trash2, UserRound } from "lucide-react";
import { adminDoctorsApi } from "../../api/admin";
import { getErrorMessage, getFieldErrors } from "../../api/axiosClient";
import { formatNumber } from "../../lib/utils";
import { useResourceList } from "../hooks/useResourceList";
import {
  discardNewUploads,
  hasFailedUploads,
  hasPendingUploads,
  toUploadItem,
} from "../lib/uploadItems";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ImageThumb } from "../components/ImageThumb";
import { SingleImageUploader } from "../components/ImageUploader";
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
  title: "",
  specialties: "",
  credentials: "",
  bio: "",
  sortOrder: "0",
  isActive: true,
  isBookable: true,
};

function appointmentCount(doctor) {
  const value = doctor?._count?.appointments;
  return typeof value === "number" ? value : null;
}

function parseSpecialties(text) {
  return [...new Set(text.split(",").map((item) => item.trim()).filter(Boolean))];
}

function toForm(doctor) {
  if (!doctor) return { ...EMPTY_FORM };
  return {
    name: doctor.name ?? "",
    slug: doctor.slug ?? "",
    title: doctor.title ?? "",
    specialties: (doctor.specialties ?? []).join(", "),
    credentials: doctor.credentials ?? "",
    bio: doctor.bio ?? "",
    sortOrder: String(doctor.sortOrder ?? 0),
    isActive: doctor.isActive !== false,
    isBookable: doctor.isBookable !== false,
  };
}

function validate(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = "Name is required";
  if (!form.title.trim()) errors.title = "Title is required";
  if (!parseSpecialties(form.specialties).length) errors.specialties = "Add at least one specialty";
  if (!form.credentials.trim()) errors.credentials = "Credentials are required";
  if (!form.bio.trim()) errors.bio = "Bio is required";
  const sortOrder = Number(form.sortOrder);
  if (form.sortOrder === "" || !Number.isInteger(sortOrder) || sortOrder < 0) {
    errors.sortOrder = "Enter a whole number (0 or more)";
  }
  return errors;
}

function buildPayload(form, photo, original) {
  const payload = {
    name: form.name.trim(),
    title: form.title.trim(),
    specialties: parseSpecialties(form.specialties),
    credentials: form.credentials.trim(),
    bio: form.bio.trim(),
    sortOrder: Number(form.sortOrder),
    isActive: form.isActive,
    isBookable: form.isBookable,
  };
  if (form.slug.trim()) payload.slug = form.slug.trim();

  const nextUrl = photo?.status === "done" ? photo.url : null;
  const nextPublicId = photo?.status === "done" ? photo.publicId ?? null : null;

  if (!original) {
    if (nextUrl) {
      payload.photoUrl = nextUrl;
      if (nextPublicId) payload.photoPublicId = nextPublicId;
    }
  } else if ((original.photoUrl ?? null) !== nextUrl) {
    payload.photoUrl = nextUrl;
    payload.photoPublicId = nextPublicId;
  }

  return payload;
}

export default function Doctors() {
  const { items, loading, error, refresh } = useResourceList(adminDoctorsApi.list);

  const [search, setSearch] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [photo, setPhoto] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [togglingKey, setTogglingKey] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = [...items].sort(
      (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name)
    );
    if (!term) return list;
    return list.filter(
      (doctor) =>
        doctor.name?.toLowerCase().includes(term) ||
        doctor.title?.toLowerCase().includes(term) ||
        doctor.specialties?.some((item) => item.toLowerCase().includes(term))
    );
  }, [items, search]);

  function openCreate() {
    setEditing(null);
    const nextSort = items.reduce((max, doctor) => Math.max(max, doctor.sortOrder ?? 0), -1) + 1;
    setForm({ ...EMPTY_FORM, sortOrder: String(Math.max(0, nextSort)) });
    setPhoto(null);
    setFieldErrors({});
    setEditorOpen(true);
  }

  function openEdit(doctor) {
    setEditing(doctor);
    setForm(toForm(doctor));
    setPhoto(
      doctor.photoUrl
        ? toUploadItem({ url: doctor.photoUrl, publicId: doctor.photoPublicId ?? null })
        : null
    );
    setFieldErrors({});
    setEditorOpen(true);
  }

  function closeEditor({ saved = false } = {}) {
    if (!saved) discardNewUploads(photo);
    setEditorOpen(false);
    setEditing(null);
    setPhoto(null);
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

    if (hasPendingUploads(photo)) {
      toast.error("Please wait for the photo upload to finish.");
      return;
    }

    const errors = validate(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    if (hasFailedUploads(photo)) {
      toast("The photo failed to upload and will not be saved.", { icon: "⚠️" });
    }

    setSaving(true);
    try {
      const payload = buildPayload(form, photo, editing);
      if (editing) {
        await adminDoctorsApi.update(editing.id, payload);
        toast.success("Doctor updated.");
      } else {
        await adminDoctorsApi.create(payload);
        toast.success("Doctor added.");
      }
      closeEditor({ saved: true });
      refresh();
    } catch (requestError) {
      setFieldErrors(getFieldErrors(requestError));
      toast.error(getErrorMessage(requestError, "Unable to save doctor."));
    } finally {
      setSaving(false);
    }
  }

  async function toggleFlag(doctor, field, value) {
    setTogglingKey(`${doctor.id}:${field}`);
    try {
      await adminDoctorsApi.update(doctor.id, { [field]: value });
      const label =
        field === "isActive"
          ? value
            ? "shown on the site"
            : "hidden from the site"
          : value
            ? "accepting bookings"
            : "not accepting bookings";
      toast.success(`${doctor.name} is now ${label}.`);
      refresh();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, "Unable to update doctor."));
    } finally {
      setTogglingKey(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const result = await adminDoctorsApi.remove(deleteTarget.id);
      toast.success(result?.message || "Doctor deleted.");
      refresh();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, "Unable to delete doctor."));
    }
  }

  const uploading = hasPendingUploads(photo);
  const deleteCount = appointmentCount(deleteTarget);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Clinic"
        title="Doctors"
        description="Your care team as shown on the About page and in the booking form."
        actions={
          <>
            <Button variant="outline" onClick={refresh} disabled={loading}>
              <RefreshCw className={loading ? "animate-spin" : undefined} />
              Refresh
            </Button>
            <Button variant="accent" onClick={openCreate}>
              <Plus />
              New doctor
            </Button>
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-solid border-sand-200 p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search name, title, or specialty…"
            className="lg:max-w-sm lg:flex-1"
          />
        </div>

        {error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : loading && !items.length ? (
          <LoadingState label="Loading doctors…" />
        ) : visible.length ? (
          <Table className="min-w-[860px]">
            <TableHeader>
              <TableRow>
                <TableHead>Doctor</TableHead>
                <TableHead>Specialties</TableHead>
                <TableHead className="text-right">Bookings</TableHead>
                <TableHead>Shown</TableHead>
                <TableHead>Bookable</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((doctor) => {
                const count = appointmentCount(doctor);
                return (
                  <TableRow key={doctor.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <ImageThumb src={doctor.photoUrl} alt={doctor.name} className="w-12" />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => openEdit(doctor)}
                            className="block max-w-[14rem] truncate text-left font-semibold text-ink-900 underline-offset-2 hover:text-amber-700 hover:underline"
                          >
                            {doctor.name}
                          </button>
                          <p className="max-w-[16rem] truncate text-[0.7rem] text-ink-500">
                            {doctor.title}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex max-w-[18rem] flex-wrap gap-1">
                        {(doctor.specialties ?? []).slice(0, 3).map((item) => (
                          <Badge key={item} tone="neutral" className="normal-case tracking-normal">
                            {item}
                          </Badge>
                        ))}
                        {(doctor.specialties ?? []).length > 3 ? (
                          <Badge tone="outline">+{doctor.specialties.length - 3}</Badge>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-right text-xs">
                      {count === null ? "—" : formatNumber(count)}
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={doctor.isActive !== false}
                        disabled={togglingKey === `${doctor.id}:isActive`}
                        onCheckedChange={(value) => toggleFlag(doctor, "isActive", value)}
                        aria-label={`${doctor.name} shown on site`}
                      />
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={doctor.isBookable !== false}
                        disabled={togglingKey === `${doctor.id}:isBookable`}
                        onCheckedChange={(value) => toggleFlag(doctor, "isBookable", value)}
                        aria-label={`${doctor.name} bookable`}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => openEdit(doctor)}>
                          <Pencil />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="iconSm"
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          onClick={() => setDeleteTarget(doctor)}
                          aria-label={`Delete ${doctor.name}`}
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
            icon={UserRound}
            title={search ? "No doctors match your search" : "No doctors yet"}
            description={search ? "Try a different name or specialty." : "Add the doctors patients can book."}
            action={
              search ? (
                <Button variant="outline" size="sm" onClick={() => setSearch("")}>
                  Clear search
                </Button>
              ) : (
                <Button variant="accent" size="sm" onClick={openCreate}>
                  <Plus />
                  New doctor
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
            <DialogTitle>{editing ? "Edit doctor" : "New doctor"}</DialogTitle>
            <DialogDescription>
              {editing ? `Update ${editing.name}.` : "Doctors appear on the About page and can be chosen when booking."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <FormField label="Photo" error={fieldErrors.photoUrl || fieldErrors.photoPublicId}>
              <SingleImageUploader value={photo} onChange={setPhoto} folder="doctors" disabled={saving} />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Name" htmlFor="doctor-name" required error={fieldErrors.name}>
                <Input
                  id="doctor-name"
                  value={form.name}
                  maxLength={160}
                  placeholder="Dr. Jane Doe, OD"
                  onChange={(event) => setField("name", event.target.value)}
                />
              </FormField>
              <FormField label="Title" htmlFor="doctor-title" required error={fieldErrors.title}>
                <Input
                  id="doctor-title"
                  value={form.title}
                  maxLength={200}
                  placeholder="Optometrist"
                  onChange={(event) => setField("title", event.target.value)}
                />
              </FormField>
            </div>

            <FormField
              label="Specialties"
              htmlFor="doctor-specialties"
              required
              hint="Separate with commas."
              error={fieldErrors.specialties}
            >
              <Input
                id="doctor-specialties"
                value={form.specialties}
                placeholder="Pediatric Eye Care, Contact Lens Fitting"
                onChange={(event) => setField("specialties", event.target.value)}
              />
            </FormField>

            <FormField label="Credentials" htmlFor="doctor-credentials" required error={fieldErrors.credentials}>
              <Textarea
                id="doctor-credentials"
                rows={2}
                value={form.credentials}
                maxLength={2000}
                onChange={(event) => setField("credentials", event.target.value)}
              />
            </FormField>

            <FormField label="Bio" htmlFor="doctor-bio" required error={fieldErrors.bio}>
              <Textarea
                id="doctor-bio"
                rows={4}
                value={form.bio}
                maxLength={5000}
                onChange={(event) => setField("bio", event.target.value)}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Slug" htmlFor="doctor-slug" hint="Leave blank to generate from the name." error={fieldErrors.slug}>
                <Input
                  id="doctor-slug"
                  value={form.slug}
                  maxLength={160}
                  onChange={(event) => setField("slug", event.target.value)}
                />
              </FormField>
              <FormField label="Sort order" htmlFor="doctor-sort" hint="Lower shows first." error={fieldErrors.sortOrder}>
                <Input
                  id="doctor-sort"
                  type="number"
                  min="0"
                  step="1"
                  value={form.sortOrder}
                  onChange={(event) => setField("sortOrder", event.target.value)}
                />
              </FormField>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <ToggleRow
                title="Shown on site"
                description="Hidden doctors don’t appear anywhere."
                checked={form.isActive}
                onChange={(value) => setField("isActive", value)}
              />
              <ToggleRow
                title="Accepting bookings"
                description="Can be chosen in the booking form."
                checked={form.isBookable}
                onChange={(value) => setField("isBookable", value)}
              />
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => closeEditor()} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving || uploading}>
                {saving
                  ? "Saving…"
                  : uploading
                    ? "Uploading photo…"
                    : editing
                      ? "Save changes"
                      : "Add doctor"}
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
        title="Delete this doctor?"
        description={
          deleteTarget
            ? deleteCount
              ? `${deleteTarget.name} has ${deleteCount} appointment${deleteCount === 1 ? "" : "s"}, so they will be hidden and stop taking bookings instead of being deleted.`
              : `${deleteTarget.name} will be permanently removed.`
            : undefined
        }
        confirmLabel={deleteCount ? "Deactivate doctor" : "Delete doctor"}
        onConfirm={handleDelete}
      />
    </div>
  );
}

function ToggleRow({ title, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-solid border-sand-200 bg-sand-50/60 p-3">
      <div>
        <p className="text-sm font-semibold text-ink-900">{title}</p>
        <p className="text-xs text-ink-500">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={title} />
    </div>
  );
}
