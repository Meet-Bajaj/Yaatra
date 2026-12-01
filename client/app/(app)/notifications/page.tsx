"use client";

import { useRef, useEffect } from "react";
import { Bell, CheckCheck, Car, AlertCircle, Tag, Clock } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { cn } from "@/lib/utils";
import { useNotificationStore } from "@/stores/notificationStore";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

interface Notification {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}

const typeConfig: Record<string, { icon: typeof Car; title: string }> = {
  booking: { icon: Car, title: "Booking" },
  reminder: { icon: Clock, title: "Reminder" },
  cancel: { icon: AlertCircle, title: "Cancelled" },
  promo: { icon: Tag, title: "Promo" },
};

function formatTimeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return "1d ago";
  return `${diffDay}d ago`;
}

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount);
  const lastCountRef = useRef<number>(-1);

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      try {
        const res = await api.get("/notifications");
        return (res.data || []) as Notification[];
      } catch {
        return [];
      }
    },
  });

  useEffect(() => {
    const unread = notifications.filter((n) => !n.readAt).length;
    if (unread !== lastCountRef.current) {
      lastCountRef.current = unread;
      setUnreadCount(unread);
    }
  }, [notifications, setUnreadCount]);

  const markAllMutation = useMutation({
    mutationFn: async () => {
      const unread = notifications.filter((n) => !n.readAt);
      await Promise.all(unread.map((n) => api.patch(`/notifications/${n.id}/read`)));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const hasUnread = notifications.some((n) => !n.readAt);

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Notifications</h1>
        {hasUnread && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            loading={markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
          >
            <CheckCheck className="h-4 w-4" /> Mark all read
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-shimmer rounded-xl" />
          ))}
        </div>
      ) : notifications.length > 0 ? (
        <div className="space-y-2">
          {notifications.map((notification) => {
            const config = typeConfig[notification.type] || { icon: Bell, title: notification.type };
            const Icon = config.icon;
            const payload = notification.payload as { title?: string; message?: string };
            return (
              <div
                key={notification.id}
                className={cn(
                  "flex gap-3 rounded-xl border p-3.5",
                  notification.readAt
                    ? "border-white/[0.06] bg-[#060608]"
                    : "border-white/15 bg-[#0a0a0c]"
                )}
              >
                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                    notification.readAt ? "bg-white/[0.05] text-white/45" : "bg-white/10 text-white"
                  )}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p
                      className={cn(
                        "text-sm font-medium",
                        notification.readAt ? "text-white/65" : "text-white"
                      )}
                    >
                      {payload.title || config.title}
                    </p>
                    {!notification.readAt && (
                      <span className="h-2 w-2 rounded-full bg-white shrink-0" aria-label="Unread" />
                    )}
                  </div>
                  {payload.message && (
                    <p className="mt-0.5 text-xs text-white/60 line-clamp-2">{payload.message}</p>
                  )}
                  <p className="mt-1 text-xs text-white/45 tabular-nums">
                    {formatTimeAgo(notification.createdAt)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="No notifications yet"
          description="Booking confirmations, driver arrivals, and updates appear here."
        />
      )}
    </div>
  );
}
