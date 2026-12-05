import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Plus, RefreshCw, Tags, Trash2 } from "lucide-react";
import { adminCategoriesApi } from "../../api/admin";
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
  description: "",
  sortOrder: "0",
  isActive: true,
};

/** Tolerates both `productCount` and Prisma's `_count.products`. */
function productCount(category) {
  const value = category?.productCount ?? category?._count?.products;
  return typeof value === "number" ? value : null;
}

function toForm(category) {
  if (!category) return { ...EMPTY_FORM };
  return {
    name: category.name ?? "",
    slug: category.slug ?? "",
    description: category.description ?? "",
    sortOrder: String(category.sortOrder ?? 0),
    isActive: category.isActive !== false,
  };
}

function validate(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = "Name is required";
  const sortOrder = Number(form.sortOrder);
  if (form.sortOrder === "" || !Number.isInteger(sortOrder) || sortOrder < 0) {
    errors.sortOrder = "Enter a whole number (0 or more)";
  }
  return errors;
}

function buildPayload(form, image, original) {
  const payload = {
    name: form.name.trim(),
    sortOrder: Number(form.sortOrder),
    isActive: form.isActive,
  };

  if (form.slug.trim()) payload.slug = form.slug.trim();

  const description = form.description.trim();
  if (description || original) payload.description = description;

  const nextUrl = image?.status === "done" ? image.url : null;
  const nextPublicId = image?.status === "done" ? image.publicId ?? null : null;

  if (!original) {
    if (nextUrl) {
      payload.imageUrl = nextUrl;
      if (nextPublicId) payload.imagePublicId = nextPublicId;
    }
  } else if ((original.imageUrl ?? null) !== nextUrl) {
    payload.imageUrl = nextUrl;
    payload.imagePublicId = nextPublicId;
  }

  return payload;
}

export default function Categories() {
  const { items, loading, error, refresh } = useResourceList(adminCategoriesApi.list);

  const [search, setSearch] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [image, setImage] = useState(null);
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
      (category) =>
        category.name?.toLowerCase().includes(term) || category.slug?.toLowerCase().includes(term)
    );
  }, [items, search]);

  function openCreate() {
    setEditing(null);
    const nextSort = items.reduce((max, category) => Math.max(max, category.sortOrder ?? 0), -1) + 1;
    setForm({ ...EMPTY_FORM, sortOrder: String(Math.max(0, nextSort)) });
    setImage(null);
    setFieldErrors({});
    setEditorOpen(true);
  }

  function openEdit(category) {
    setEditing(category);
    setForm(toForm(category));
    setImage(
      category.imageUrl
        ? toUploadItem({ url: category.imageUrl, publicId: category.imagePublicId ?? null })
        : null
    );
    setFieldErrors({});
    setEditorOpen(true);
  }

  function closeEditor({ saved = false } = {}) {
    if (!saved) discardNewUploads(image);
    setEditorOpen(false);
    setEditing(null);
    setImage(null);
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

    if (hasPendingUploads(image)) {
      toast.error("Please wait for the image upload to finish.");
      return;
    }

    const errors = validate(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    if (hasFailedUploads(image)) {
      toast("The image failed to upload and will not be saved.", { icon: "⚠️" });
    }

    setSaving(true);
    try {
      const payload = buildPayload(form, image, editing);
      if (editing) {
        await adminCategoriesApi.update(editing.id, payload);
        toast.success("Category updated.");
      } else {
        await adminCategoriesApi.create(payload);
        toast.success("Category created.");
      }
      closeEditor({ saved: true });
      refresh();
    } catch (requestError) {
      setFieldErrors(getFieldErrors(requestError));
      toast.error(getErrorMessage(requestError, "Unable to save category."));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(category, isActive) {
    setTogglingId(category.id);
    try {
      await adminCategoriesApi.update(category.id, { isActive });
      toast.success(`${category.name} is now ${isActive ? "active" : "hidden"}.`);
      refresh();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, "Unable to update category."));
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await adminCategoriesApi.remove(deleteTarget.id);
      toast.success("Category deleted.");
      refresh();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, "Unable to delete category."), {
        duration: requestError?.status === 409 ? 6000 : 4000,
      });
    }
  }

  const uploading = hasPendingUploads(image);
  const deleteCount = productCount(deleteTarget);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Catalog"
        title="Categories"
        description="Organise the storefront catalog. Inactive categories are hidden from shoppers."
        actions={
          <>
            <Button variant="outline" onClick={refresh} disabled={loading}>
              <RefreshCw className={loading ? "animate-spin" : undefined} />
              Refresh
            </Button>
            <Button variant="accent" onClick={openCreate}>
              <Plus />
              New category
            </Button>
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-solid border-sand-200 p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search categories…"
            className="lg:max-w-sm lg:flex-1"
          />
        </div>

        {error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : loading && !items.length ? (
          <LoadingState label="Loading categories…" />
        ) : visible.length ? (
          <Table className="min-w-[760px]">
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead className="text-right">Products</TableHead>
                <TableHead className="text-center">Sort</TableHead>
                <TableHead>Active</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((category) => {
                const count = productCount(category);
                return (
                  <TableRow key={category.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <ImageThumb src={category.imageUrl} alt={category.name} className="w-16" />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => openEdit(category)}
                            className="block max-w-[16rem] truncate text-left font-semibold text-ink-900 underline-offset-2 hover:text-amber-700 hover:underline"
                          >
                            {category.name}
                          </button>
                          {category.description ? (
                            <p className="max-w-[18rem] truncate text-[0.7rem] text-ink-500">
                              {category.description}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-ink-600">{category.slug}</TableCell>
                    <TableCell className="text-right font-semibold">
                      {count === null ? "—" : formatNumber(count)}
                    </TableCell>
                    <TableCell className="text-center text-xs text-ink-600">
                      {category.sortOrder ?? 0}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={category.isActive !== false}
                          disabled={togglingId === category.id}
                          onCheckedChange={(value) => toggleActive(category, value)}
                          aria-label={`${category.name} active`}
                        />
                        {category.isActive === false ? <Badge tone="outline">Hidden</Badge> : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => openEdit(category)}>
                          <Pencil />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="iconSm"
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          onClick={() => setDeleteTarget(category)}
                          aria-label={`Delete ${category.name}`}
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
            icon={Tags}
            title={search ? "No categories match your search" : "No categories yet"}
            description={
              search
                ? "Try a different name or slug."
                : "Create categories to group products on the storefront."
            }
            action={
              search ? (
                <Button variant="outline" size="sm" onClick={() => setSearch("")}>
                  Clear search
                </Button>
              ) : (
                <Button variant="accent" size="sm" onClick={openCreate}>
                  <Plus />
                  New category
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
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit category" : "New category"}</DialogTitle>
            <DialogDescription>
              {editing
                ? `Update ${editing.name}.`
                : "Categories group products in the shop filters and on the home page."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <FormField label="Image" error={fieldErrors.imageUrl || fieldErrors.imagePublicId}>
              <SingleImageUploader value={image} onChange={setImage} folder="categories" disabled={saving} />
            </FormField>

            <FormField label="Name" htmlFor="category-name" required error={fieldErrors.name}>
              <Input
                id="category-name"
                value={form.name}
                maxLength={120}
                onChange={(event) => setField("name", event.target.value)}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Slug" htmlFor="category-slug" hint="Leave blank to generate from the name." error={fieldErrors.slug}>
                <Input
                  id="category-slug"
                  value={form.slug}
                  maxLength={120}
                  onChange={(event) => setField("slug", event.target.value)}
                />
              </FormField>
              <FormField label="Sort order" htmlFor="category-sort" hint="Lower numbers show first." error={fieldErrors.sortOrder}>
                <Input
                  id="category-sort"
                  type="number"
                  min="0"
                  step="1"
                  value={form.sortOrder}
                  onChange={(event) => setField("sortOrder", event.target.value)}
                />
              </FormField>
            </div>

            <FormField label="Description" htmlFor="category-description" error={fieldErrors.description}>
              <Textarea
                id="category-description"
                rows={3}
                value={form.description}
                maxLength={2000}
                onChange={(event) => setField("description", event.target.value)}
              />
            </FormField>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-solid border-sand-200 bg-sand-50/60 p-3">
              <div>
                <p className="text-sm font-semibold text-ink-900">Active</p>
                <p className="text-xs text-ink-500">Inactive categories are hidden from the storefront.</p>
              </div>
              <Switch
                checked={form.isActive}
                onCheckedChange={(value) => setField("isActive", value)}
                aria-label="Active"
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
                    ? "Uploading image…"
                    : editing
                      ? "Save changes"
                      : "Create category"}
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
        title="Delete this category?"
        description={
          deleteTarget
            ? deleteCount
              ? `"${deleteTarget.name}" still has ${deleteCount} product${deleteCount === 1 ? "" : "s"}. Move or delete them first, or deactivate the category instead.`
              : `"${deleteTarget.name}" will be permanently removed.`
            : undefined
        }
        confirmLabel="Delete category"
        onConfirm={handleDelete}
      />
    </div>
  );
}
