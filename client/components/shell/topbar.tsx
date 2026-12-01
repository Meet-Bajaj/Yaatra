"use client";

import { Bell, Menu, Plus } from "lucide-react";
import Link from "next/link";
import { useNotificationStore } from "@/stores/notificationStore";
import { useAuthStore } from "@/stores/authStore";
import { getInitials } from "@/lib/utils";

interface TopbarProps {
  onMenuToggle?: () => void;
}

export function Topbar({ onMenuToggle }: TopbarProps) {
  const { user } = useAuthStore();
  const { unreadCount } = useNotificationStore();

  const isDriverOnly = user?.role === "DRIVER";
  const isAdmin = user?.role === "ADMIN";
  const quickAction = isAdmin
    ? { href: "/admin/verification", label: "Review queue" }
    : isDriverOnly
      ? { href: "/driver/offer-seat", label: "Offer a seat" }
      : { href: "/ride-now", label: "Book a ride" };

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#050506]/90 px-4 backdrop-blur-md md:px-8">
      <div className="flex items-center gap-3">
        {onMenuToggle && (
          <button
            type="button"
            onClick={onMenuToggle}
            aria-label="Open navigation menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-white/65 hover:bg-white/10 hover:text-white transition-colors md:hidden touch-target"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        <Link href="/dashboard" className="text-base font-bold tracking-tight text-white md:hidden">
          Yaatra
        </Link>
      </div>

      <div className="flex items-center gap-2">
        <Link
          href={quickAction.href}
          className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-xs font-medium text-white hover:bg-white/[0.1] transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          {quickAction.label}
        </Link>

        <Link
          href="/notifications"
          aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
          className="relative flex h-10 w-10 items-center justify-center rounded-xl text-white/65 hover:bg-white/10 hover:text-white transition-colors touch-target"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-black tabular-nums">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Link>

        <Link
          href="/profile"
          className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-white/[0.06] transition-colors touch-target"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-white overflow-hidden">
            {user?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatarUrl}
                alt={user.name || "Profile"}
                className="h-8 w-8 rounded-full object-cover"
              />
            ) : (
              getInitials(user?.name || "U")
            )}
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-sm font-medium text-white leading-tight">{user?.name || "Account"}</p>
            <p className="text-[11px] text-white/55 capitalize leading-tight">
              {user?.role?.toLowerCase()}
            </p>
          </div>
        </Link>
      </div>
    </header>
  );
}
