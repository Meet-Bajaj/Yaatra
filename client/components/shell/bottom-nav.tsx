"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Navigation,
  Calendar,
  Clock,
  Wallet,
  Inbox,
  TrendingUp,
  ShieldCheck,
  Users,
  Radio,
  Car,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";

const riderItems = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/ride-now", label: "Ride", icon: Navigation },
  { href: "/plan-commute", label: "Commute", icon: Calendar },
  { href: "/rides", label: "Rides", icon: Clock },
  { href: "/wallet", label: "Wallet", icon: Wallet },
];

const driverItems = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/driver/online", label: "Online", icon: Radio },
  { href: "/driver/earnings", label: "Earn", icon: TrendingUp },
  { href: "/driver/requests", label: "Requests", icon: Inbox },
  { href: "/driver/vehicles", label: "Vehicles", icon: Car },
];

const bothItems = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/ride-now", label: "Ride", icon: Navigation },
  { href: "/driver/online", label: "Drive", icon: Radio },
  { href: "/rides", label: "Rides", icon: Clock },
  { href: "/wallet", label: "Wallet", icon: Wallet },
];

const adminItems = [
  { href: "/admin", label: "Home", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/verification", label: "Verify", icon: ShieldCheck },
  { href: "/admin/disputes", label: "Disputes", icon: Inbox },
  { href: "/wallet", label: "Wallet", icon: Wallet },
];

export function BottomNav() {
  const pathname = usePathname();
  const { user } = useAuthStore();

  const role = user?.role;
  const items =
    role === "ADMIN"
      ? adminItems
      : role === "BOTH"
        ? bothItems
        : role === "DRIVER"
          ? driverItems
          : riderItems;

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 inset-x-0 z-30 border-t border-white/10 bg-[#050506]/95 pb-safe backdrop-blur-lg"
    >
      <div className="flex items-center justify-around px-1 py-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-w-[56px] flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-colors",
                active ? "text-white" : "text-white/55 hover:text-white/80"
              )}
            >
              <div
                className={cn(
                  "flex h-8 w-10 items-center justify-center rounded-lg transition-colors",
                  active ? "bg-white/15" : ""
                )}
              >
                <Icon className="h-[18px] w-[18px]" />
              </div>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
