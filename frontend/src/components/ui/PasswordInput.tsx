import { forwardRef, useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

interface PasswordInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const [visible, setVisible] = useState(false);
    const inputId = id || props.name;
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-ink-700">
            {label}
          </label>
        )}
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-ink-400">
            <Lock className="h-4 w-4" />
          </span>
          <input
            ref={ref}
            id={inputId}
            type={visible ? "text" : "password"}
            className={cn(
              "h-10 w-full rounded-lg border border-ink-200 bg-white px-3 pr-10 pl-10 text-sm text-ink-900 placeholder:text-ink-400",
              "transition-colors focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100",
              error && "border-danger-600 focus:border-danger-600 focus:ring-danger-100",
              className
            )}
            {...props}
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="absolute inset-y-0 left-3 flex items-center text-ink-400 hover:text-ink-700"
            tabIndex={-1}
          >
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {error && <p className="mt-1 text-xs font-medium text-danger-600">{error}</p>}
        {!error && hint && <p className="mt-1 text-xs text-ink-500">{hint}</p>}
      </div>
    );
  }
);
PasswordInput.displayName = "PasswordInput";
