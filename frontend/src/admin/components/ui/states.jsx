import { cn } from "../../../lib/utils";

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 px-6 py-16 text-center", className)}>
      {Icon ? (
        <div className="flex size-12 items-center justify-center rounded-2xl border border-solid border-sand-200 bg-sand-50 text-ink-400">
          <Icon className="size-5" />
        </div>
      ) : null}
      <div className="space-y-1">
        <p className="text-sm font-bold text-ink-800">{title}</p>
        {description ? <p className="max-w-sm text-xs leading-relaxed text-ink-500">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry, className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 px-6 py-16 text-center", className)}>
      <div className="flex size-12 items-center justify-center rounded-2xl border border-solid border-rose-200 bg-rose-50 text-rose-600">
        <span className="text-lg font-black">!</span>
      </div>
      <p className="max-w-md text-sm font-medium text-ink-700">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg border border-solid border-sand-300 bg-white px-3 py-1.5 text-xs font-bold text-ink-800 transition-colors hover:border-ink-700"
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}

export { LoadingState } from "./spinner";
