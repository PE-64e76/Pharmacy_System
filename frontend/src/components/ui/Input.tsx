import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: ReactNode;
  error?: string;
  label?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, icon, error, label, hint, id, ...props }, ref) => {
    const inputId = id || props.name;
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-ink-700">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-ink-400">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              "h-10 w-full rounded-lg border border-ink-200 bg-white px-3 text-sm text-ink-900 placeholder:text-ink-400",
              "transition-colors focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100",
              "disabled:cursor-not-allowed disabled:bg-ink-50",
              icon && "pr-10",
              error && "border-danger-600 focus:border-danger-600 focus:ring-danger-100",
              className
            )}
            {...props}
          />
        </div>
        {error && <p className="mt-1 text-xs font-medium text-danger-600">{error}</p>}
        {!error && hint && <p className="mt-1 text-xs text-ink-500">{hint}</p>}
      </div>
    );
  }
);
Input.displayName = "Input";
