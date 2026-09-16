import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "neutral" | "success" | "danger" | "warning" | "brand";

const variantClasses: Record<BadgeVariant, string> = {
  neutral: "bg-ink-100 text-ink-700 ring-1 ring-inset ring-ink-200",
  success: "bg-success-100 text-success-700 ring-1 ring-inset ring-success-200",
  danger: "bg-danger-100 text-danger-700 ring-1 ring-inset ring-danger-200",
  warning: "bg-warning-100 text-warning-700 ring-1 ring-inset ring-warning-200",
  brand: "bg-brand-100 text-brand-700 ring-1 ring-inset ring-brand-200",
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
        variantClasses[variant],
        className
      )}
      {...props}
    />
  );
}
