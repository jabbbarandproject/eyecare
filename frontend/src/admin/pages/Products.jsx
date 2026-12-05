import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Glasses, Pencil, Plus, RefreshCw, RotateCcw, Star, Trash2 } from "lucide-react";
import { adminCategoriesApi, adminProductsApi } from "../../api/admin";
import { getErrorMessage, getFieldErrors } from "../../api/axiosClient";
import { cn, formatCurrency, titleCase } from "../../lib/utils";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useResourceList } from "../hooks/useResourceList";
import {
  discardNewUploads,
  hasFailedUploads,
  hasPendingUploads,
  toImagePayload,
  toUploadItems,
} from "../lib/uploadItems";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ImageThumb } from "../components/ImageThumb";
import { ImageUploader } from "../components/ImageUploader";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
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
import { Switch } from "../components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";

const PRODUCT_STATUSES = ["ACTIVE", "DRAFT", "ARCHIVED"];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "popularity", label: "Most popular" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
];

const OPTIONAL_TEXT_FIELDS = ["frameShape", "gender", "material", "lensType", "size", "colorway"];

const EMPTY_FORM = {
  name: "",
  sku: "",
  slug: "",
  description: "",
  categoryId: "",
  price: "",
  compareAtPrice: "",
  stock: "0",
  lowStockThreshold: "5",
  popularity: "0",
  status: "ACTIVE",
  isFeatured: false,
  frameShape: "",
  gender: "",
  material: "",
  lensType: "",
  size: "",
  colorway: "",
};

function toForm(product) {
  if (!product) return { ...EMPTY_FORM };
  const text = (value) => (value === null || value === undefined ? "" : String(value));
  return {
    name: text(product.name),
    sku: text(product.sku),
    slug: text(product.slug),
    description: text(product.description),
    categoryId: text(product.categoryId ?? product.category?.id),
    price: text(product.price),
    compareAtPrice: text(product.compareAtPrice),
    stock: text(product.stock ?? 0),
    lowStockThreshold: text(product.lowStockThreshold ?? 5),
    popularity: text(product.popularity ?? 0),
    status: product.status ?? "ACTIVE",
    isFeatured: Boolean(product.isFeatured),
    frameShape: text(product.frameShape),
    gender: text(product.gender),
    material: text(product.material),
    lensType: text(product.lensType),
    size: text(product.size),
    colorway: text(product.colorway),
  };
}

function validate(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = "Name is required";
  if (!form.description.trim()) errors.description = "Description is required";
  if (!form.categoryId) errors.categoryId = "Category is required";

  const price = Number(form.price);
  if (form.price === "" || !Number.isFinite(price) || price <= 0) {
    errors.price = "Price must be greater than 0";
  }

  if (form.compareAtPrice !== "") {
    const compare = Number(form.compareAtPrice);
    if (!Number.isFinite(compare) || compare <= 0) {
      errors.compareAtPrice = "Must be greater than 0";
    } else if (Number.isFinite(price) && compare <= price) {
      errors.compareAtPrice = "Should be higher than the price";
    }
  }

  ["stock", "lowStockThreshold", "popularity"].forEach((field) => {
    const value = Number(form[field]);
    if (form[field] === "" || !Number.isInteger(value) || value < 0) {
      errors[field] = "Enter a whole number (0 or more)";
    }
  });

  return errors;
}

function buildPayload(form, images, original) {
  const payload = {
    name: form.name.trim(),
    description: form.description.trim(),
    categoryId: form.categoryId,
    price: Number(form.price),
    stock: Number(form.stock),
    lowStockThreshold: Number(form.lowStockThreshold),
    popularity: Number(form.popularity),
    status: form.status,
    isFeatured: form.isFeatured,
    images: toImagePayload(images),
  };

  if (form.sku.trim()) payload.sku = form.sku.trim();
  if (form.slug.trim()) payload.slug = form.slug.trim();

  if (form.compareAtPrice !== "") {
    payload.compareAtPrice = Number(form.compareAtPrice);
  } else if (original && original.compareAtPrice !== null && original.compareAtPrice !== undefined) {
    // Clearing a previously set compare-at price.
    payload.compareAtPrice = null;
  }

  OPTIONAL_TEXT_FIELDS.forEach((field) => {
    const value = form[field].trim();
    // On create omit blanks; on update send "" so the API clears the value.
    if (value || original) payload[field] = value;
  });

  return payload;
}

function stockState(product) {
  const stock = Number(product.stock ?? 0);
  const threshold = Number(product.lowStockThreshold ?? 5);
  if (stock <= 0) return "out";
  if (stock <= threshold) return "low";
  return "ok";
}

export default function Products() {
  const { items, meta, filters, loading, error, refresh, updateFilters, setPage } =
    useResourceList(adminProductsApi.list, { limit: 10, sort: "newest" });

  const [search, setSearch] = useState(filters.search ?? "");
  const debouncedSearch = useDebouncedValue(search);

  const [categories, setCategories] = useState([]);
  const [categoriesError, setCategoriesError] = useState("");

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [images, setImages] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const next = debouncedSearch.trim() || undefined;
    if ((filters.search || undefined) === next) return;
    updateFilters({ search: next });
  }, [debouncedSearch, filters.search, updateFilters]);

  useEffect(() => {
    let active = true;
    adminCategoriesApi
      .list()
      .then((list) => {
        if (active) setCategories(Array.isArray(list) ? list : []);
      })
      .catch((requestError) => {
        if (active) setCategoriesError(getErrorMessage(requestError, "Unable to load categories."));
      });
    return () => {
      active = false;
    };
  }, []);

  const categoryOptions = useMemo(
    () => [...categories].sort((a, b) => a.name.localeCompare(b.name)),
    [categories]
  );

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, categoryId: categoryOptions.length === 1 ? categoryOptions[0].id : "" });
    setImages([]);
    setFieldErrors({});
    setEditorOpen(true);
  }

  function openEdit(product) {
    setEditing(product);
    setForm(toForm(product));
    setImages(toUploadItems(product.images));
    setFieldErrors({});
    setEditorOpen(true);
  }

  function closeEditor({ saved = false } = {}) {
    if (!saved) discardNewUploads(images);
    setEditorOpen(false);
    setEditing(null);
    setImages([]);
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

    if (hasPendingUploads(images)) {
      toast.error("Please wait for image uploads to finish.");
      return;
    }

    const errors = validate(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    if (hasFailedUploads(images)) {
      toast("Images that failed to upload will be skipped.", { icon: "⚠️" });
    }

    setSaving(true);
    try {
      const payload = buildPayload(form, images, editing);
      if (editing) {
        await adminProductsApi.update(editing.id, payload);
        toast.success("Product updated.");
      } else {
        await adminProductsApi.create(payload);
        toast.success("Product created.");
      }
      closeEditor({ saved: true });
      refresh();
    } catch (requestError) {
      const apiErrors = getFieldErrors(requestError);
      const imageError = Object.entries(apiErrors).find(([key]) => key.startsWith("images"))?.[1];
      setFieldErrors({ ...apiErrors, ...(imageError ? { images: imageError } : {}) });
      toast.error(getErrorMessage(requestError, "Unable to save product."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const result = await adminProductsApi.remove(deleteTarget.id);
      const message = result?.message || "Product deleted.";
      if (/archiv/i.test(message)) toast(message, { icon: "📦", duration: 5000 });
      else toast.success(message);
      if (items.length === 1 && (filters.page ?? 1) > 1) setPage((filters.page ?? 1) - 1);
      else refresh();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, "Unable to delete product."));
    }
  }

  function resetFilters() {
    setSearch("");
    updateFilters({ search: undefined, category: undefined, status: undefined });
  }

  const hasFilters = Boolean(filters.search || filters.category || filters.status);
  const uploading = hasPendingUploads(images);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Catalog"
        title="Products"
        description="Manage eyewear listings, pricing, stock levels, and product photography."
        actions={
          <>
            <Button variant="outline" onClick={refresh} disabled={loading}>
              <RefreshCw className={loading ? "animate-spin" : undefined} />
              Refresh
            </Button>
            <Button variant="accent" onClick={openCreate}>
              <Plus />
              New product
            </Button>
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-solid border-sand-200 p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search name, SKU, colorway…"
            className="lg:max-w-sm lg:flex-1"
          />

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={filters.category ?? "all"}
              onValueChange={(value) =>
                updateFilters({ category: value === "all" ? undefined : value })
              }
            >
              <SelectTrigger className="w-[11rem]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {categoryOptions.map((category) => (
                  <SelectItem key={category.id} value={category.slug}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.status ?? "all"}
              onValueChange={(value) =>
                updateFilters({ status: value === "all" ? undefined : value })
              }
            >
              <SelectTrigger className="w-[9rem]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {PRODUCT_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {titleCase(status)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.sort ?? "newest"}
              onValueChange={(value) => updateFilters({ sort: value })}
            >
              <SelectTrigger className="w-[10.5rem]">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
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
          <LoadingState label="Loading products…" />
        ) : items.length ? (
          <>
            <Table className="min-w-[860px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Stock</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-center">Featured</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((product) => {
                  const stock = stockState(product);
                  return (
                    <TableRow key={product.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <ImageThumb
                            src={product.images?.[0]?.url ?? product.images?.[0]}
                            alt={product.images?.[0]?.alt || product.name}
                          />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => openEdit(product)}
                              className="block max-w-[16rem] truncate text-left font-semibold text-ink-900 underline-offset-2 hover:text-amber-700 hover:underline"
                            >
                              {product.name}
                            </button>
                            <p className="text-[0.7rem] text-ink-500">{product.sku || "—"}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-ink-600">
                        {product.category?.name ?? "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <p className="font-semibold">{formatCurrency(product.price)}</p>
                        {product.compareAtPrice ? (
                          <p className="text-[0.7rem] text-ink-400 line-through">
                            {formatCurrency(product.compareAtPrice)}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-col items-end gap-1">
                          <span
                            className={cn(
                              "font-semibold",
                              stock === "out" && "text-rose-600",
                              stock === "low" && "text-amber-700"
                            )}
                          >
                            {product.stock ?? 0}
                          </span>
                          {stock === "out" ? (
                            <Badge tone="danger">Out of stock</Badge>
                          ) : stock === "low" ? (
                            <Badge tone="warning">Low stock</Badge>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge value={product.status} />
                      </TableCell>
                      <TableCell className="text-center">
                        {product.isFeatured ? (
                          <Star
                            className="mx-auto size-4 fill-amber-400 text-amber-500"
                            aria-label="Featured"
                          />
                        ) : (
                          <span className="text-xs text-ink-300">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button variant="outline" size="sm" onClick={() => openEdit(product)}>
                            <Pencil />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="iconSm"
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            onClick={() => setDeleteTarget(product)}
                            aria-label={`Delete ${product.name}`}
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
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        ) : (
          <EmptyState
            icon={Glasses}
            title={hasFilters ? "No products match these filters" : "No products yet"}
            description={
              hasFilters
                ? "Try a different category, status, or search term."
                : "Add your first product to start selling on the storefront."
            }
            action={
              hasFilters ? (
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button variant="accent" size="sm" onClick={openCreate}>
                  <Plus />
                  New product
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
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit product" : "New product"}</DialogTitle>
            <DialogDescription>
              {editing
                ? `Update ${editing.name}. Changes go live on the storefront when the product is Active.`
                : "Draft products stay hidden from the storefront until you set them Active."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            <Section title="Images">
              <ImageUploader value={images} onChange={setImages} folder="products" max={10} disabled={saving} />
              {fieldErrors.images ? (
                <p className="text-xs font-semibold text-rose-600">{fieldErrors.images}</p>
              ) : null}
            </Section>

            <Section title="Details">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Name" htmlFor="product-name" required error={fieldErrors.name} className="sm:col-span-2">
                  <Input
                    id="product-name"
                    value={form.name}
                    maxLength={200}
                    onChange={(event) => setField("name", event.target.value)}
                  />
                </FormField>
                <FormField label="Category" required error={fieldErrors.categoryId}>
                  <Select value={form.categoryId} onValueChange={(value) => setField("categoryId", value)}>
                    <SelectTrigger aria-label="Category">
                      <SelectValue placeholder={categoriesError ? "Categories unavailable" : "Choose a category"} />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryOptions.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                          {category.isActive === false ? " (inactive)" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
                <FormField label="Status" error={fieldErrors.status}>
                  <Select value={form.status} onValueChange={(value) => setField("status", value)}>
                    <SelectTrigger aria-label="Status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRODUCT_STATUSES.map((status) => (
                        <SelectItem key={status} value={status}>
                          {titleCase(status)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
                <FormField label="SKU" htmlFor="product-sku" hint="Leave blank to auto-generate." error={fieldErrors.sku}>
                  <Input
                    id="product-sku"
                    value={form.sku}
                    maxLength={60}
                    onChange={(event) => setField("sku", event.target.value)}
                  />
                </FormField>
                <FormField label="Slug" htmlFor="product-slug" hint="Leave blank to generate from the name." error={fieldErrors.slug}>
                  <Input
                    id="product-slug"
                    value={form.slug}
                    maxLength={200}
                    onChange={(event) => setField("slug", event.target.value)}
                  />
                </FormField>
                <FormField label="Description" htmlFor="product-description" required error={fieldErrors.description} className="sm:col-span-2">
                  <Textarea
                    id="product-description"
                    rows={4}
                    value={form.description}
                    maxLength={10000}
                    onChange={(event) => setField("description", event.target.value)}
                  />
                </FormField>
              </div>
            </Section>

            <Section title="Pricing & inventory">
              <div className="grid gap-4 sm:grid-cols-3">
                <FormField label="Price" htmlFor="product-price" required error={fieldErrors.price}>
                  <Input
                    id="product-price"
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    value={form.price}
                    onChange={(event) => setField("price", event.target.value)}
                  />
                </FormField>
                <FormField label="Compare-at price" htmlFor="product-compare" hint="Optional original price." error={fieldErrors.compareAtPrice}>
                  <Input
                    id="product-compare"
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    value={form.compareAtPrice}
                    onChange={(event) => setField("compareAtPrice", event.target.value)}
                  />
                </FormField>
                <FormField label="Popularity" htmlFor="product-popularity" hint="Higher sorts first." error={fieldErrors.popularity}>
                  <Input
                    id="product-popularity"
                    type="number"
                    min="0"
                    step="1"
                    value={form.popularity}
                    onChange={(event) => setField("popularity", event.target.value)}
                  />
                </FormField>
                <FormField label="Stock" htmlFor="product-stock" error={fieldErrors.stock}>
                  <Input
                    id="product-stock"
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={(event) => setField("stock", event.target.value)}
                  />
                </FormField>
                <FormField label="Low-stock alert at" htmlFor="product-low" error={fieldErrors.lowStockThreshold}>
                  <Input
                    id="product-low"
                    type="number"
                    min="0"
                    step="1"
                    value={form.lowStockThreshold}
                    onChange={(event) => setField("lowStockThreshold", event.target.value)}
                  />
                </FormField>
                <FormField label="Featured">
                  <div className="flex h-10 items-center gap-3">
                    <Switch
                      id="product-featured"
                      checked={form.isFeatured}
                      onCheckedChange={(value) => setField("isFeatured", value)}
                      aria-label="Featured on the home page"
                    />
                    <span className="text-xs text-ink-600">Show on the home page</span>
                  </div>
                </FormField>
              </div>
            </Section>

            <Section title="Attributes">
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  ["frameShape", "Frame shape", "e.g. Round"],
                  ["gender", "Gender", "e.g. Unisex"],
                  ["material", "Material", "e.g. Acetate"],
                  ["lensType", "Lens type", "e.g. Polarized"],
                  ["size", "Size", "e.g. 52-18-140"],
                  ["colorway", "Colorway", "e.g. Tortoise"],
                ].map(([field, label, placeholder]) => (
                  <FormField key={field} label={label} htmlFor={`product-${field}`} error={fieldErrors[field]}>
                    <Input
                      id={`product-${field}`}
                      value={form[field]}
                      placeholder={placeholder}
                      maxLength={field === "frameShape" ? 60 : field === "gender" ? 30 : 120}
                      onChange={(event) => setField(field, event.target.value)}
                    />
                  </FormField>
                ))}
              </div>
            </Section>

            <DialogFooter>
              <Button variant="outline" onClick={() => closeEditor()} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving || uploading}>
                {saving
                  ? "Saving…"
                  : uploading
                    ? "Uploading images…"
                    : editing
                      ? "Save changes"
                      : "Create product"}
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
        title="Delete this product?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" will be removed from the catalog. Products that appear in past orders are archived instead so order history stays intact.`
            : undefined
        }
        confirmLabel="Delete product"
        onConfirm={handleDelete}
      />
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="space-y-3">
      <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-ink-500">{title}</p>
      {children}
    </section>
  );
}
