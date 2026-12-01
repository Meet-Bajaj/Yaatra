"use client";

import Link from "next/link";
import { Users, Car, Wallet, FileCheck, AlertTriangle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { formatINR } from "@/lib/utils";

interface AdminStats {
  totalUsers?: number;
  activeUsers?: number;
  totalDrivers?: number;
  totalRiders?: number;
  totalBookings?: number;
  completedBookings?: number;
  pendingDocVerifications?: number;
  openDisputes?: number;
  totalRevenue?: number;
}

export default function AdminDashboardPage() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      try {
        const res = await api.get(API.admin.stats);
        return res.data as AdminStats;
      } catch {
        return null;
      }
    },
  });

  const statCards = [
    { label: "Total users", value: stats?.totalUsers ?? 0, icon: Users },
    { label: "Active users", value: stats?.activeUsers ?? 0, icon: Users },
    { label: "Revenue", value: formatINR(stats?.totalRevenue ?? 0), icon: Wallet },
    { label: "Completed rides", value: stats?.completedBookings ?? 0, icon: Car },
    { label: "Pending docs", value: stats?.pendingDocVerifications ?? 0, icon: FileCheck, href: "/admin/verification" },
    { label: "Open disputes", value: stats?.openDisputes ?? 0, icon: AlertTriangle, href: "/admin/disputes" },
  ];

  return (
    <div className="animate-fade-in space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">Admin Overview</h1>
        <p className="mt-0.5 text-sm text-white/60">Platform metrics and pending actions</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 tabular-nums">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          const card = (
            <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 transition-colors hover:border-white/20">
              <Icon className="mb-2.5 h-5 w-5 text-white/55" />
              <p className="text-2xl font-semibold text-white">
                {isLoading ? "—" : stat.value}
              </p>
              <p className="mt-0.5 text-xs text-white/60">{stat.label}</p>
            </div>
          );
          return stat.href ? (
            <Link key={stat.label} href={stat.href}>
              {card}
            </Link>
          ) : (
            <div key={stat.label}>{card}</div>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-3 tabular-nums">
        <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4">
          <p className="text-xs text-white/60 mb-1">Registered drivers</p>
          <p className="text-xl font-semibold text-white">{isLoading ? "—" : (stats?.totalDrivers ?? 0)}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4">
          <p className="text-xs text-white/60 mb-1">Registered riders</p>
          <p className="text-xl font-semibold text-white">{isLoading ? "—" : (stats?.totalRiders ?? 0)}</p>
        </div>
      </div>
    </div>
  );
}
