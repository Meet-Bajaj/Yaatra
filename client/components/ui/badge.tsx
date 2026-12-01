import { cn } from "@/lib/utils";

type BadgeVariant =
  | "default"
  | "carpool"
  | "pro"
  | "women"
  | "success"
  | "warning"
  | "destructive";

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: "bg-white/10 text-white/75",
  carpool: "bg-emerald-500/15 text-emerald-300",
  pro: "bg-sky-500/15 text-sky-300",
  women: "bg-pink-500/15 text-pink-300",
  success: "bg-emerald-500/15 text-emerald-300",
  warning: "bg-amber-500/15 text-amber-300",
  destructive: "bg-red-500/15 text-red-300",
};

function Badge({ children, variant = "default", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-wide",
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export { Badge };
