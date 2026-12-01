"use client";

import { useState } from "react";
import { Clock, Calendar } from "lucide-react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { cn, formatINR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

interface Ride {
  id: string;
  pickupAddress?: string;
  dropoffAddress?: string;
  dropAddress?: string;
  status: string;
  scheduledFor?: string;
  fare?: number;
  driver?: { name: string };
  createdAt: string;
}

function statusBadgeVariant(status: string) {
  if (status === "CONFIRMED" || status === "COMPLETED") return "success" as const;
  if (status === "CANCELLED") return "destructive" as const;
  if (status === "IN_PROGRESS" || status === "ARRIVING" || status === "DRIVER_ASSIGNED") return "pro" as const;
  return "warning" as const;
}

export default function RidesPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"upcoming" | "history">("upcoming");

  const { data: upcomingRides = [], isLoading: loadingUpcoming } = useQuery({
    queryKey: ["rides-upcoming"],
    queryFn: async () => {
      try {
        const res = await api.get(API.rides.upcoming);
        return (res.data || []) as Ride[];
      } catch {
        return [];
      }
    },
  });

  const { data: historyRides = [], isLoading: loadingHistory } = useQuery({
    queryKey: ["rides-history"],
    queryFn: async () => {
      try {
        const res = await api.get(API.rides.history);
        return (res.data || []) as Ride[];
      } catch {
        return [];
      }
    },
    enabled: tab === "history",
  });

  const rides = tab === "upcoming" ? upcomingRides : historyRides;
  const isLoading = tab === "upcoming" ? loadingUpcoming : loadingHistory;

  return (
    <div className="animate-fade-in space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight text-white">My Rides</h1>

      <div className="flex gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "upcoming"}
          onClick={() => setTab("upcoming")}
          className={cn(
            "flex-1 rounded-lg py-2.5 text-sm font-medium transition-colors cursor-pointer",
            tab === "upcoming" ? "bg-white text-black" : "text-white/60 hover:text-white"
          )}
        >
          Upcoming
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "history"}
          onClick={() => setTab("history")}
          className={cn(
            "flex-1 rounded-lg py-2.5 text-sm font-medium transition-colors cursor-pointer",
            tab === "history" ? "bg-white text-black" : "text-white/60 hover:text-white"
          )}
        >
          History
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-24 animate-shimmer rounded-2xl" />
          ))}
        </div>
      ) : rides.length > 0 ? (
        <div className="space-y-2.5">
          {rides.map((ride) => (
            <button
              key={ride.id}
              type="button"
              onClick={() => router.push(`/rides/${ride.id}`)}
              className="w-full text-left rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 transition-colors hover:border-white/25 hover:bg-white/[0.03] cursor-pointer"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs text-white/60 tabular-nums">
                  <Clock className="h-3.5 w-3.5" />
                  {ride.scheduledFor
                    ? new Date(ride.scheduledFor).toLocaleDateString()
                    : new Date(ride.createdAt).toLocaleDateString()}
                </span>
                <Badge variant={statusBadgeVariant(ride.status)}>
                  {ride.status.replace("_", " ")}
                </Badge>
              </div>
              <p className="mb-1.5 text-sm font-medium text-white">
                {ride.pickupAddress || "Pickup"} → {ride.dropoffAddress || ride.dropAddress || "Dropoff"}
              </p>
              <div className="flex items-center justify-between">
                <p className="text-xs text-white/60">
                  {ride.driver?.name ? `Driver: ${ride.driver.name}` : "Assigning driver"}
                </p>
                {ride.fare != null && (
                  <p className="text-sm font-semibold text-white tabular-nums">{formatINR(ride.fare)}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Calendar className="h-6 w-6" />}
          title={tab === "upcoming" ? "No upcoming rides" : "No past rides"}
          description={
            tab === "upcoming"
              ? "Book an on-demand ride or join a daily carpool."
              : "Completed and cancelled rides appear here."
          }
          action={
            tab === "upcoming" ? (
              <Button type="button" size="sm" onClick={() => router.push("/ride-now")}>
                Find a ride
              </Button>
            ) : undefined
          }
        />
      )}
    </div>
  );
}
