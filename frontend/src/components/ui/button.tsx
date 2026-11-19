import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:h-4 [&_svg]:w-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-r from-[#D4AF37] to-[#C5A028] text-white hover:from-[#C5A028] hover:to-[#A88419] shadow-md border border-[rgba(212,175,55,0.4)] font-semibold transition-all hover:text-white",
        destructive:
          "bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500/30 font-semibold shadow-sm",
        outline:
          "border border-[rgba(212,175,55,0.35)] bg-[#0A1628]/80 text-white shadow-sm hover:bg-[rgba(212,175,55,0.15)] hover:border-[#D4AF37] hover:text-white",
        secondary:
          "bg-[#132238] border border-[rgba(212,175,55,0.25)] text-white hover:bg-[#1C3252] hover:text-white",
        ghost:
          "text-[#D1D5DB] hover:bg-[rgba(212,175,55,0.15)] hover:text-white",
        link: "text-[#F0D77A] underline-offset-4 hover:underline hover:text-[#D4AF37]",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md gap-1.5 px-3",
        lg: "h-10 rounded-md px-6",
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
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }