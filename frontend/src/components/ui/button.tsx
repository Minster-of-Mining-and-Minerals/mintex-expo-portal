import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { Loader2 } from "lucide-react"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:h-4 [&_svg]:w-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        /* The one main action of a view: navy, white text */
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        /* Highlighted secondary action (rare): deep gold, white text */
        accent: "bg-golden-deep text-white hover:bg-golden-deep/90",
        /* Delete / remove — always confirmed */
        destructive:
          "bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500/30",
        /* Most secondary actions: white, slate-300 border, navy text */
        outline:
          "border border-input bg-card text-primary hover:bg-slate-50",
        /* Low-emphasis actions: slate-100, navy text */
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-slate-200",
        /* Toolbars, "Cancel" inside panels */
        ghost: "text-slate-700 hover:bg-slate-100 hover:text-slate-900",
        /* Inline links */
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 gap-1.5 px-3",
        lg: "h-10 px-6",
        icon: "h-9 w-9",
        "icon-sm": "h-8 w-8",
        "icon-lg": "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    /** Shows a spinner and disables the button so it can't be pressed twice. */
    loading?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && !asChild ? (
        <>
          <Loader2 className="animate-spin" aria-hidden="true" />
          {children}
        </>
      ) : (
        children
      )}
    </Comp>
  )
}

export { Button, buttonVariants }
