import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "../../../lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-solid border-transparent text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-sand-50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-ink-900 text-sand-50 hover:bg-ink-800 shadow-sm",
        accent: "bg-amber-500 text-ink-950 hover:bg-amber-400 shadow-sm",
        outline:
          "border-sand-300 bg-white text-ink-900 hover:border-ink-700 hover:bg-mist-50",
        ghost: "text-ink-700 hover:bg-mist-100 hover:text-ink-900",
        subtle: "bg-mist-100 text-ink-800 hover:bg-mist-200",
        destructive: "bg-clay-500 text-white hover:bg-[#c66344] shadow-sm",
        link: "text-ink-700 underline-offset-4 hover:text-amber-600 hover:underline",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-8 rounded-lg px-3 text-xs",
        lg: "h-11 px-6",
        icon: "size-9 rounded-lg",
        iconSm: "size-8 rounded-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export function Button({ className, variant, size, asChild = false, type = "button", ...props }) {
  const Component = asChild ? Slot : "button";
  return (
    <Component
      type={asChild ? undefined : type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { buttonVariants };
