import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-white/[0.07] bg-[#0a0a0c] px-6 py-12 text-center",
        className
      )}
    >
      <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.06] text-white/45">
        {icon || <Inbox className="h-6 w-6" />}
      </div>
      <h3 className="mb-1 text-base font-semibold text-white">{title}</h3>
      {description && (
        <p className="mb-5 max-w-sm text-sm text-white/60 leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

export { EmptyState };
