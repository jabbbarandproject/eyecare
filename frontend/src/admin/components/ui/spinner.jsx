import { Loader2 } from "lucide-react";
import { cn } from "../../../lib/utils";

export function Spinner({ className }) {
  return <Loader2 className={cn("size-5 animate-spin text-ink-500", className)} />;
}

export function LoadingState({ label = "Loading…", className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 px-6 py-16", className)}>
      <Spinner className="size-6 text-amber-500" />
      <p className="text-sm font-medium text-ink-500">{label}</p>
    </div>
  );
}

export function FullScreenLoader({ label = "Loading workspace…" }) {
  return (
    <div className="admin-root flex min-h-screen items-center justify-center bg-sand-50">
      <div className="flex flex-col items-center gap-4">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-ink-900 text-amber-400 shadow-panel">
          <Loader2 className="size-6 animate-spin" />
        </div>
        <p className="text-sm font-semibold text-ink-600">{label}</p>
      </div>
    </div>
  );
}
