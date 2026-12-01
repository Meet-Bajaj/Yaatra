"use client";

import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "prefix"> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: ReactNode;
  prefix?: ReactNode;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, icon, prefix, id, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const messageId = error || hint ? `${inputId}-msg` : undefined;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-sm font-medium text-white/80"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-stretch">
          {prefix && (
            <span className="flex h-11 items-center rounded-l-xl border border-r-0 border-white/10 bg-white/[0.04] px-3.5 text-sm font-medium text-white/65 select-none">
              {prefix}
            </span>
          )}
          <div className="relative flex-1">
            {icon && !prefix && (
              <div className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/45">
                {icon}
              </div>
            )}
            <input
              ref={ref}
              id={inputId}
              aria-invalid={error ? true : undefined}
              aria-describedby={messageId}
              className={cn(
                "flex h-11 w-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-sm text-white",
                prefix ? "rounded-r-xl" : "rounded-xl",
                "placeholder:text-white/50",
                "transition-colors duration-150",
                "focus:border-white/35 focus:bg-white/[0.06] focus:outline-none focus:ring-2 focus:ring-white/15",
                "disabled:cursor-not-allowed disabled:opacity-50",
                icon && !prefix && "pl-10",
                error && "border-red-500/60 focus:border-red-400 focus:ring-red-500/20",
                className
              )}
              {...props}
            />
          </div>
        </div>
        {error ? (
          <p id={messageId} role="alert" className="mt-1.5 text-xs text-red-400">
            {error}
          </p>
        ) : hint ? (
          <p id={messageId} className="mt-1.5 text-xs text-white/55">
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = "Input";
export { Input };
