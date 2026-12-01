import { cn } from "@/lib/utils";

interface ChipProps {
  children: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
  variant?: "default" | "outline";
  className?: string;
}

function Chip({ children, active, onClick, variant = "default", className }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-150 whitespace-nowrap cursor-pointer",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30",
        {
          "bg-white text-black": active && variant === "default",
          "bg-white/[0.08] text-white/70 hover:bg-white/[0.14] hover:text-white":
            !active && variant === "default",
          "border border-white/20 text-white/70 hover:border-white/40 hover:text-white":
            variant === "outline",
        },
        className
      )}
    >
      {children}
    </button>
  );
}

export { Chip };
