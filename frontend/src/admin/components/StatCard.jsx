import { cn } from "../../lib/utils";

const TONE_STYLES = {
  ink: "bg-ink-900 text-amber-400",
  amber: "bg-amber-500 text-ink-950",
  mist: "bg-mist-200 text-ink-800",
  clay: "bg-clay-500 text-white",
};

export function StatCard({ label, value, hint, icon: Icon, tone = "ink", className }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-solid border-sand-200 bg-white p-5 shadow-panel",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-ink-500">
            {label}
          </p>
          <p className="font-display text-2xl font-semibold tracking-tight text-ink-900">
            {value}
          </p>
        </div>
        {Icon ? (
          <span
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-xl",
              TONE_STYLES[tone] ?? TONE_STYLES.ink
            )}
          >
            <Icon className="size-5" />
          </span>
        ) : null}
      </div>
      {hint ? <p className="mt-3 text-xs font-medium text-ink-500">{hint}</p> : null}
    </div>
  );
}
