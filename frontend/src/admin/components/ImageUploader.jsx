import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  GripVertical,
  ImagePlus,
  Link2,
  RotateCw,
  Star,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_UPLOAD_BYTES,
  deleteImage,
  uploadImage,
} from "../../api/admin/uploads.api";
import { getErrorMessage } from "../../api/axiosClient";
import { cn } from "../../lib/utils";
import { IMAGE_SIZES, imageUrl } from "../../lib/image";
import { createUploadKey } from "../lib/uploadItems";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

const ACCEPT_ATTR = ACCEPTED_IMAGE_TYPES.join(",");
const TYPE_LABEL = "JPEG, PNG, WebP, AVIF or GIF";
const SIZE_LABEL = `${MAX_UPLOAD_BYTES / (1024 * 1024)} MB`;
const REORDER_TYPE = "application/x-admin-image-index";

function validateFile(file) {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    return `${file.name}: unsupported type. Use ${TYPE_LABEL}.`;
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return `${file.name}: larger than ${SIZE_LABEL}.`;
  }
  return null;
}

function uploadErrorMessage(error) {
  switch (error?.status) {
    case 413:
      return `File is larger than ${SIZE_LABEL}.`;
    case 503:
      return getErrorMessage(error, "Image uploads are not configured.");
    case 502:
      return getErrorMessage(error, "The image host failed. Please try again.");
    default:
      return getErrorMessage(error, "Upload failed.");
  }
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Shared upload engine for the multi and single uploaders.
 * `patchItem(key, patch)` must apply a partial update to the item with `key`.
 */
function useUploadEngine({ folder, patchItem }) {
  const controllers = useRef(new Map());
  const objectUrls = useRef(new Set());
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const activeControllers = controllers.current;
    const activeUrls = objectUrls.current;
    return () => {
      activeControllers.forEach((controller) => controller.abort());
      activeControllers.clear();
      activeUrls.forEach((url) => URL.revokeObjectURL(url));
      activeUrls.clear();
    };
  }, []);

  const createItem = useCallback((file) => {
    const previewUrl = URL.createObjectURL(file);
    objectUrls.current.add(previewUrl);
    return {
      key: createUploadKey(),
      url: "",
      publicId: null,
      alt: "",
      status: "uploading",
      progress: 0,
      error: "",
      isNew: true,
      file,
      previewUrl,
    };
  }, []);

  const upload = useCallback(
    async (item) => {
      if (!item?.file) return;
      const controller = new AbortController();
      controllers.current.set(item.key, controller);
      patchItem(item.key, { status: "uploading", progress: 0, error: "" });

      try {
        const result = await uploadImage(item.file, {
          folder,
          signal: controller.signal,
          onProgress: (progress) => patchItem(item.key, { progress }),
        });
        patchItem(item.key, {
          status: "done",
          progress: 100,
          url: result.url,
          publicId: result.publicId ?? null,
          width: result.width,
          height: result.height,
          file: undefined,
        });
        setNotice("");
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error?.status === 503) setNotice(uploadErrorMessage(error));
        patchItem(item.key, { status: "error", error: uploadErrorMessage(error) });
      } finally {
        controllers.current.delete(item.key);
      }
    },
    [folder, patchItem]
  );

  /** Abort, free the preview, and delete an unsaved upload (best effort). */
  const release = useCallback((item) => {
    if (!item) return;
    controllers.current.get(item.key)?.abort();
    controllers.current.delete(item.key);
    if (item.previewUrl) {
      URL.revokeObjectURL(item.previewUrl);
      objectUrls.current.delete(item.previewUrl);
    }
    if (item.isNew && item.publicId) deleteImage(item.publicId).catch(() => {});
  }, []);

  return { notice, createItem, upload, release };
}

function NotConfiguredNotice({ message }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-solid border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      <div>
        <p className="font-bold">Image uploads are unavailable</p>
        <p>{message}</p>
        <p className="mt-1 text-amber-700">
          You can still paste a public image URL below, or try again once uploads are configured.
        </p>
      </div>
    </div>
  );
}

function DropZone({ onFiles, multiple, disabled, compact, children }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  function hasFiles(event) {
    return Array.from(event.dataTransfer?.types ?? []).includes("Files");
  }

  return (
    <div
      onDragEnter={(event) => {
        if (disabled || !hasFiles(event)) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragOver={(event) => {
        if (disabled || !hasFiles(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        setDragging(false);
      }}
      onDrop={(event) => {
        if (disabled || !hasFiles(event)) return;
        event.preventDefault();
        setDragging(false);
        onFiles(Array.from(event.dataTransfer.files ?? []));
      }}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-sand-300 bg-sand-50/60 px-4 text-center transition-colors hover:border-amber-500 hover:bg-amber-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40 disabled:cursor-not-allowed disabled:opacity-60",
          compact ? "py-5" : "py-7",
          dragging && "border-amber-500 bg-amber-50"
        )}
      >
        <span className="flex size-10 items-center justify-center rounded-xl bg-white text-amber-600 shadow-sm">
          <UploadCloud className="size-5" />
        </span>
        {children}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        multiple={multiple}
        hidden
        onChange={(event) => {
          onFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
    </div>
  );
}

function UrlAdder({ onAdd, disabled, label = "Add by URL" }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");

  function submit() {
    const url = value.trim();
    if (!isHttpUrl(url)) {
      toast.error("Enter a valid http(s) image URL.");
      return;
    }
    onAdd(url);
    setValue("");
    setOpen(false);
  }

  if (!open) {
    return (
      <Button
        variant="link"
        size="sm"
        className="h-auto px-0 text-xs"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        <Link2 />
        {label}
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Input
        type="url"
        autoFocus
        value={value}
        placeholder="https://…"
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            submit();
          }
          if (event.key === "Escape") {
            event.preventDefault();
            setOpen(false);
          }
        }}
        className="h-8 text-xs"
      />
      <Button size="sm" onClick={submit}>
        Add
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
        Cancel
      </Button>
    </div>
  );
}

function ImagePreview({ item, size, className }) {
  const src = item.url ? imageUrl(item.url, size) : item.previewUrl;
  return (
    <div className={cn("relative overflow-hidden bg-sand-100", className)}>
      {src ? (
        <img
          src={src}
          alt={item.alt || ""}
          className="block size-full object-cover"
          draggable={false}
        />
      ) : null}

      {item.status === "uploading" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-end bg-ink-950/35 p-2">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/40">
            <div
              className="h-full rounded-full bg-amber-400 transition-[width] duration-200"
              style={{ width: `${item.progress ?? 0}%` }}
            />
          </div>
          <span className="mt-1 text-[0.65rem] font-bold text-white">
            {item.progress >= 100 ? "Processing…" : `${item.progress ?? 0}%`}
          </span>
        </div>
      ) : null}

      {item.status === "error" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-rose-950/60 p-2 text-center">
          <AlertTriangle className="size-4 text-rose-100" />
          <span className="line-clamp-3 text-[0.65rem] font-semibold leading-snug text-white">
            {item.error || "Upload failed"}
          </span>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Multi-image uploader (products).
 *
 * Props:
 * - value: upload items (see admin/lib/uploadItems.js)
 * - onChange: receives a new array OR an updater fn — pass a useState setter.
 * - folder: Cloudinary folder hint ("products" | "categories")
 * - max: maximum number of images (default 10)
 * - disabled
 *
 * The first image is the product's main image. Images can be reordered by
 * dragging a tile or with the arrow buttons.
 */
export function ImageUploader({ value, onChange, folder = "products", max = 10, disabled }) {
  const items = Array.isArray(value) ? value : [];
  const [dragIndex, setDragIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);

  const patchItem = useCallback(
    (key, patch) =>
      onChange((previous) =>
        (previous ?? []).map((item) => (item.key === key ? { ...item, ...patch } : item))
      ),
    [onChange]
  );

  const { notice, createItem, upload, release } = useUploadEngine({ folder, patchItem });

  function addFiles(files) {
    if (!files.length) return;
    const errors = [];
    const valid = [];

    files.forEach((file) => {
      const problem = validateFile(file);
      if (problem) errors.push(problem);
      else valid.push(file);
    });

    const slots = Math.max(0, max - items.length);
    if (valid.length > slots) {
      errors.push(
        slots
          ? `Only ${slots} more image${slots === 1 ? "" : "s"} allowed (max ${max}).`
          : `You already have the maximum of ${max} images.`
      );
    }

    errors.forEach((message) => toast.error(message));

    const accepted = valid.slice(0, slots).map(createItem);
    if (!accepted.length) return;

    onChange((previous) => [...(previous ?? []), ...accepted]);
    accepted.forEach(upload);
  }

  function addUrl(url) {
    if (items.length >= max) {
      toast.error(`You already have the maximum of ${max} images.`);
      return;
    }
    onChange((previous) => [
      ...(previous ?? []),
      {
        key: createUploadKey(),
        url,
        publicId: null,
        alt: "",
        status: "done",
        progress: 100,
        error: "",
        isNew: false,
      },
    ]);
  }

  function remove(item) {
    release(item);
    onChange((previous) => (previous ?? []).filter((entry) => entry.key !== item.key));
  }

  function move(from, to) {
    if (to < 0 || to >= items.length || from === to) return;
    onChange((previous) => {
      const next = [...(previous ?? [])];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }

  function setAlt(key, alt) {
    patchItem(key, { alt });
  }

  const full = items.length >= max;

  return (
    <div className="space-y-3">
      <NotConfiguredNotice message={notice} />

      {items.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {items.map((item, index) => (
            <li
              key={item.key}
              draggable={!disabled}
              onDragStart={(event) => {
                setDragIndex(index);
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData(REORDER_TYPE, String(index));
              }}
              onDragOver={(event) => {
                if (!Array.from(event.dataTransfer.types).includes(REORDER_TYPE)) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                if (overIndex !== index) setOverIndex(index);
              }}
              onDrop={(event) => {
                const raw = event.dataTransfer.getData(REORDER_TYPE);
                if (raw === "") return;
                event.preventDefault();
                move(Number(raw), index);
                setDragIndex(null);
                setOverIndex(null);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setOverIndex(null);
              }}
              className={cn(
                "group flex flex-col overflow-hidden rounded-xl border border-solid border-sand-200 bg-white shadow-sm transition",
                index === 0 && "border-amber-400 ring-1 ring-amber-300",
                dragIndex === index && "opacity-50",
                overIndex === index && dragIndex !== index && "ring-2 ring-amber-500"
              )}
            >
              <div className="relative">
                <ImagePreview item={item} size={IMAGE_SIZES.adminPreview} className="aspect-square" />
                {index === 0 ? (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-[0.08em] text-ink-950 shadow-sm">
                    <Star className="size-3" />
                    Main
                  </span>
                ) : null}
                {!disabled ? (
                  <span
                    className="absolute right-2 top-2 hidden cursor-grab rounded-md bg-white/90 p-1 text-ink-600 shadow-sm group-hover:block"
                    title="Drag to reorder"
                  >
                    <GripVertical className="size-3.5" />
                  </span>
                ) : null}
              </div>

              <div className="space-y-1.5 p-2">
                <Input
                  value={item.alt ?? ""}
                  onChange={(event) => setAlt(item.key, event.target.value)}
                  placeholder="Alt text (optional)"
                  maxLength={200}
                  disabled={disabled}
                  className="h-8 rounded-lg px-2 text-xs"
                  aria-label={`Alt text for image ${index + 1}`}
                />
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="iconSm"
                      className="size-7"
                      onClick={() => move(index, index - 1)}
                      disabled={disabled || index === 0}
                      aria-label="Move earlier"
                      title="Move earlier"
                    >
                      <ArrowLeft />
                    </Button>
                    <Button
                      variant="ghost"
                      size="iconSm"
                      className="size-7"
                      onClick={() => move(index, index + 1)}
                      disabled={disabled || index === items.length - 1}
                      aria-label="Move later"
                      title="Move later"
                    >
                      <ArrowRight />
                    </Button>
                    {index !== 0 ? (
                      <Button
                        variant="ghost"
                        size="iconSm"
                        className="size-7"
                        onClick={() => move(index, 0)}
                        disabled={disabled}
                        aria-label="Make main image"
                        title="Make main image"
                      >
                        <Star />
                      </Button>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-0.5">
                    {item.status === "error" && item.file ? (
                      <Button
                        variant="ghost"
                        size="iconSm"
                        className="size-7"
                        onClick={() => upload(item)}
                        disabled={disabled}
                        aria-label="Retry upload"
                        title="Retry upload"
                      >
                        <RotateCw />
                      </Button>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="iconSm"
                      className="size-7 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      onClick={() => remove(item)}
                      disabled={disabled}
                      aria-label="Remove image"
                      title="Remove image"
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {!full ? (
        <DropZone onFiles={addFiles} multiple disabled={disabled} compact={items.length > 0}>
          <span className="text-sm font-semibold text-ink-800">
            {items.length ? "Add more images" : "Drag images here or click to browse"}
          </span>
          <span className="text-xs text-ink-500">
            {TYPE_LABEL} · up to {SIZE_LABEL} each · {items.length}/{max} used
          </span>
        </DropZone>
      ) : (
        <p className="text-xs text-ink-500">
          Maximum of {max} images reached. Remove one to add another.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[0.7rem] text-ink-500">
          The first image is the main image. Drag tiles or use the arrows to reorder.
        </p>
        {!full ? <UrlAdder onAdd={addUrl} disabled={disabled} /> : null}
      </div>
    </div>
  );
}

/**
 * Single-image uploader (categories).
 *
 * Props:
 * - value: one upload item or null
 * - onChange: receives an item/null OR an updater fn — pass a useState setter.
 * - folder: Cloudinary folder hint (default "categories")
 * - disabled
 */
export function SingleImageUploader({ value, onChange, folder = "categories", disabled }) {
  const patchItem = useCallback(
    (key, patch) =>
      onChange((previous) => (previous && previous.key === key ? { ...previous, ...patch } : previous)),
    [onChange]
  );

  const { notice, createItem, upload, release } = useUploadEngine({ folder, patchItem });

  function replaceWith(next) {
    if (value) release(value);
    onChange(next);
  }

  function addFiles(files) {
    if (!files.length) return;
    const [file] = files;
    if (files.length > 1) toast.error("Only one image can be used here; the first file was taken.");
    const problem = validateFile(file);
    if (problem) {
      toast.error(problem);
      return;
    }
    const item = createItem(file);
    replaceWith(item);
    upload(item);
  }

  function addUrl(url) {
    replaceWith({
      key: createUploadKey(),
      url,
      publicId: null,
      alt: "",
      status: "done",
      progress: 100,
      error: "",
      isNew: false,
    });
  }

  return (
    <div className="space-y-3">
      <NotConfiguredNotice message={notice} />

      {value ? (
        <div className="flex items-start gap-4">
          <ImagePreview
            item={value}
            size={IMAGE_SIZES.adminPreview}
            className="aspect-[4/3] w-40 shrink-0 rounded-xl border border-solid border-sand-200"
          />
          <div className="flex flex-col gap-2">
            <DropZoneButton onFiles={addFiles} disabled={disabled || value.status === "uploading"} />
            {value.status === "error" && value.file ? (
              <Button variant="outline" size="sm" onClick={() => upload(value)} disabled={disabled}>
                <RotateCw />
                Retry upload
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              onClick={() => replaceWith(null)}
              disabled={disabled}
            >
              <Trash2 />
              Remove image
            </Button>
          </div>
        </div>
      ) : (
        <DropZone onFiles={addFiles} disabled={disabled}>
          <span className="text-sm font-semibold text-ink-800">
            Drag an image here or click to browse
          </span>
          <span className="text-xs text-ink-500">
            {TYPE_LABEL} · up to {SIZE_LABEL}
          </span>
        </DropZone>
      )}

      <UrlAdder
        onAdd={addUrl}
        disabled={disabled}
        label={value ? "Replace with an image URL" : "Use an image URL instead"}
      />
    </div>
  );
}

function DropZoneButton({ onFiles, disabled }) {
  const inputRef = useRef(null);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={disabled}>
        <ImagePlus />
        Replace image
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        hidden
        onChange={(event) => {
          onFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
    </>
  );
}
