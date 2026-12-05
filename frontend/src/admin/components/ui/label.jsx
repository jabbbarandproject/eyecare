import * as LabelPrimitive from "@radix-ui/react-label";
import { cn } from "../../../lib/utils";

export function Label({ className, ...props }) {
  return (
    <LabelPrimitive.Root
      className={cn(
        "text-[0.7rem] font-bold uppercase tracking-[0.14em] text-ink-600 select-none",
        className
      )}
      {...props}
    />
  );
}
