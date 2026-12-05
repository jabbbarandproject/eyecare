import { cn } from "../../../lib/utils";
import { Label } from "./label";

/**
 * Label + control + hint/error wrapper used by every admin form.
 */
export function FormField({ label, htmlFor, hint, error, required, className, children }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label ? (
        <Label htmlFor={htmlFor}>
          {label}
          {required ? <span className="ml-0.5 text-clay-500">*</span> : null}
        </Label>
      ) : null}
      {children}
      {error ? (
        <p className="text-xs font-semibold text-rose-600">{error}</p>
      ) : hint ? (
        <p className="text-xs text-ink-500">{hint}</p>
      ) : null}
    </div>
  );
}
