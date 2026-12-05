import { useState } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "../../lib/utils";
import { IMAGE_SIZES, imageUrl } from "../../lib/image";

/** Small square thumbnail for admin tables, with a placeholder fallback. */
export function ImageThumb({ src, alt, size = IMAGE_SIZES.adminThumb, className }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const url = imageUrl(src, size);
  const showImage = Boolean(url) && failedSrc !== url;

  return (
    <div
      className={cn(
        "flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-solid border-sand-200 bg-sand-100 text-ink-300",
        className
      )}
    >
      {showImage ? (
        <img
          src={url}
          alt={alt ?? ""}
          loading="lazy"
          className="size-full object-cover"
          onError={() => setFailedSrc(url)}
        />
      ) : (
        <ImageOff className="size-4" />
      )}
    </div>
  );
}
