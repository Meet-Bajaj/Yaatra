import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "ghost" | "destructive";
  size?: "sm" | "md" | "lg" | "icon";
  loading?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "default",
      size = "md",
      disabled,
      loading = false,
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-150",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-black",
          "disabled:pointer-events-none disabled:opacity-45",
          "active:scale-[0.985]",
          "select-none cursor-pointer whitespace-nowrap",
          {
            "bg-white text-black hover:bg-white/90 shadow-sm shadow-white/5":
              variant === "default",
            "border border-white/15 bg-white/[0.02] text-white hover:bg-white/[0.07] hover:border-white/25":
              variant === "outline",
            "bg-transparent text-white/75 hover:bg-white/[0.07] hover:text-white":
              variant === "ghost",
            "bg-red-500/15 border border-red-500/30 text-red-300 hover:bg-red-500/25 hover:text-red-200":
              variant === "destructive",
          },
          {
            "h-10 px-4 text-sm": size === "sm",
            "h-11 px-5 text-sm": size === "md",
            "h-12 px-6 text-sm font-semibold": size === "lg",
            "h-11 w-11 p-0": size === "icon",
          },
          className
        )}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
export { Button };
