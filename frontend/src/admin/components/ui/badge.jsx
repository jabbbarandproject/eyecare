import { cva } from "class-variance-authority";
import { cn } from "../../../lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border border-solid px-2.5 py-0.5 text-[0.68rem] font-bold uppercase tracking-[0.08em] whitespace-nowrap",
  {
    variants: {
      tone: {
        neutral: "border-sand-300 bg-sand-100 text-ink-700",
        success: "border-emerald-200 bg-emerald-50 text-emerald-700",
        warning: "border-amber-200 bg-amber-50 text-amber-700",
        danger: "border-rose-200 bg-rose-50 text-rose-700",
        info: "border-sky-200 bg-sky-50 text-sky-700",
        accent: "border-amber-300 bg-amber-100 text-ink-900",
        dark: "border-ink-800 bg-ink-900 text-sand-50",
        outline: "border-sand-300 bg-transparent text-ink-600",
      },
    },
    defaultVariants: { tone: "neutral" },
  }
);

export function Badge({ className, tone, ...props }) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
