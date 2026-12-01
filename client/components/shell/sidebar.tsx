"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Navigation,
  Calendar,
  CalendarCheck,
  Clock,
  Wallet,
  Bell,
  ShieldCheck,
  User,
  LogOut,
  X,
  PlusCircle,
  ListChecks,
  Inbox,
  Radio,
  TrendingUp,
  Car,
  Users,
  FileCheck,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/ride-now", label: "Ride Now", icon: Navigation },
  { href: "/plan-commute", label: "Plan Commute", icon: Calendar },
  { href: "/schedules", label: "Schedules", icon: CalendarCheck },
  { href: "/rides", label: "My Rides", icon: Clock },
  { href: "/wallet", label: "Wallet", icon: Wallet },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/safety", label: "Safety", icon: ShieldCheck },
  { href: "/profile", label: "Profile", icon: User },
];

const driverItems = [
  { href: "/driver/online", label: "Go Online", icon: Radio },
  { href: "/driver/requests", label: "Requests", icon: Inbox },
  { href: "/driver/offer-seat", label: "Offer a Seat", icon: PlusCircle },
  { href: "/driver/offers", label: "My Offers", icon: ListChecks },
  { href: "/driver/earnings", label: "Earnings", icon: TrendingUp },
  { href: "/driver/vehicles", label: "Vehicles & KYC", icon: Car },
];

const adminItems = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/verification", label: "Verification", icon: FileCheck },
  { href: "/admin/disputes", label: "Disputes", icon: AlertTriangle },
];

interface SidebarProps {
  onClose?: () => void;
}

export function Sidebar({ onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();

  const isDriver = user?.role === "DRIVER" || user?.role === "BOTH";
  const isAdmin = user?.role === "ADMIN";

  const renderLinks = (items: typeof navItems) =>
    items.map((item) => {
      const Icon = item.icon;
      const active =
        item.href === "/admin"
          ? pathname === "/admin"
          : pathname === item.href || pathname.startsWith(item.href + "/");
      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={onClose}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors mb-0.5 touch-target",
            active
              ? "bg-white/[0.1] text-white"
              : "text-white/60 hover:bg-white/[0.05] hover:text-white"
          )}
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span>{item.label}</span>
        </Link>
      );
    });

  return (
    <aside className="flex h-full w-64 flex-col border-r border-white/[0.08] bg-[#050506]">
      <div className="flex h-14 items-center justify-between border-b border-white/[0.08] px-4">
        <Link href="/dashboard" onClick={onClose} className="text-lg font-bold tracking-tight text-white">
          Yaatra
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white transition-colors md:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-3 space-y-5" aria-label="Sidebar navigation">
        <div className="px-3">{renderLinks(navItems)}</div>

        {isDriver && (
          <div className="px-3">
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/45">
              Driver
            </p>
            {renderLinks(driverItems)}
          </div>
        )}

        {isAdmin && (
          <div className="px-3">
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/45">
              Admin
            </p>
            {renderLinks(adminItems)}
          </div>
        )}
      </nav>

      <div className="border-t border-white/[0.08] p-3">
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/60 hover:bg-white/[0.06] hover:text-white transition-colors touch-target cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
