import { cn } from "../../../lib/utils";

export function Input({ className, type = "text", ...props }) {
  return (
    <input
      type={type}
      className={cn(
        "flex h-10 w-full rounded-xl border border-solid border-sand-300 bg-white px-3 py-2 text-sm text-ink-900 shadow-sm transition-colors placeholder:text-ink-500/45 focus-visible:border-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/20 disabled:cursor-not-allowed disabled:bg-sand-100 disabled:opacity-70",
        className
      )}
      {...props}
    />
  );
}

export function Textarea({ className, rows = 4, ...props }) {
  return (
    <textarea
      rows={rows}
      className={cn(
        "flex w-full rounded-xl border border-solid border-sand-300 bg-white px-3 py-2 text-sm leading-relaxed text-ink-900 shadow-sm transition-colors placeholder:text-ink-500/45 focus-visible:border-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/20 disabled:cursor-not-allowed disabled:bg-sand-100 disabled:opacity-70",
        className
      )}
      {...props}
    />
  );
}
