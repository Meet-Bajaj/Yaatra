"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Star, Users, Clock, IndianRupee, RefreshCw } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useRideSearchStore } from "@/stores/rideSearchStore";
import { fetchAvailableRides } from "@/lib/ride-search";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Badge } from "@/components/ui/badge";
import { RatingBar } from "@/components/ui/rating-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { RouteMap } from "@/components/maps/route-map";
import { cn, formatINR } from "@/lib/utils";

export default function RideOptionsPage() {
  const router = useRouter();
  const { pickup, dropoff, filters, setFilters, setSelectedRide } = useRideSearchStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: rides = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ["rides-available", pickup?.address, dropoff?.address, filters],
    queryFn: () => fetchAvailableRides({ pickup, dropoff, filters }),
    enabled: Boolean(pickup && dropoff),
  });

  if (!pickup || !dropoff) {
    return (
      <div className="animate-fade-in space-y-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Go back"
            onClick={() => router.push("/ride-now")}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-semibold text-white">Available Rides</h1>
        </div>
        <EmptyState
          title="No route selected"
          description="Choose a pickup and destination to see available drivers and carpools."
          action={
            <Button size="sm" onClick={() => router.push("/ride-now")}>
              Set pickup &amp; dropoff
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            aria-label="Back to Ride Now"
            onClick={() => router.back()}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10 hover:text-white transition-colors shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-white">Available Rides</h1>
            <p className="text-xs text-white/60 truncate">
              {pickup.address} → {dropoff.address}
            </p>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          loading={isFetching && !isLoading}
          onClick={() => refetch()}
        >
          {!isFetching && <RefreshCw className="h-3.5 w-3.5" />}
          Refresh
        </Button>
      </div>

      <RouteMap
        pickup={{ lat: pickup.lat, lng: pickup.lng, address: pickup.address }}
        dropoff={{ lat: dropoff.lat, lng: dropoff.lng, address: dropoff.address }}
        height="170px"
      />

      <div className="flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter rides">
        <Chip active={filters.type === "all"} onClick={() => setFilters({ type: "all" })}>
          All
        </Chip>
        <Chip active={filters.type === "carpool"} onClick={() => setFilters({ type: "carpool" })}>
          <Users className="h-3.5 w-3.5" /> Carpool
        </Chip>
        <Chip active={filters.type === "professional"} onClick={() => setFilters({ type: "professional" })}>
          <Star className="h-3.5 w-3.5" /> Pro
        </Chip>
        <Chip active={filters.sortBy === "price"} onClick={() => setFilters({ sortBy: "price" })}>
          <IndianRupee className="h-3.5 w-3.5" /> Lowest fare
        </Chip>
        <Chip active={filters.sortBy === "time"} onClick={() => setFilters({ sortBy: "time" })}>
          <Clock className="h-3.5 w-3.5" /> Fastest
        </Chip>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 animate-shimmer rounded-2xl" />
          ))}
        </div>
      ) : rides.length > 0 ? (
        <div className="space-y-3">
          {rides.map((ride) => (
            <div
              key={ride.id}
              className={cn(
                "rounded-2xl border bg-[#0a0a0c] p-4 transition-colors",
                selectedId === ride.id
                  ? "border-white bg-white/[0.04]"
                  : "border-white/10 hover:border-white/25"
              )}
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-sm font-semibold text-white shrink-0">
                    {ride.driverName?.[0] || "D"}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{ride.driverName}</p>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <RatingBar value={Math.round(ride.driverRating || 0)} size="sm" />
                      <span className="text-xs text-white/60 tabular-nums">{ride.driverRating}</span>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {ride.womenOnly && <Badge variant="women">Women only</Badge>}
                  <Badge variant={ride.type === "carpool" ? "carpool" : "pro"}>
                    {ride.type === "carpool" ? "Carpool" : "Pro"}
                  </Badge>
                </div>
              </div>

              {ride.vehicle && (
                <p className="mb-2.5 text-xs text-white/55">{ride.vehicle}</p>
              )}

              <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-white/60 tabular-nums">
                {ride.eta != null && (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {ride.eta} min away
                  </span>
                )}
                {ride.seats != null && <span>{ride.seats} seat{ride.seats === 1 ? "" : "s"} left</span>}
                {ride.departure && <span>{ride.departure}</span>}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/[0.07]">
                <p className="text-lg font-semibold text-white tabular-nums">{formatINR(ride.fare)}</p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setSelectedId(ride.id);
                    setSelectedRide(ride);
                    router.push("/ride-now/confirm");
                  }}
                >
                  Select ride
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No matching rides right now"
          description="Try switching filters, refreshing, or adjusting your pickup and destination."
          action={
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => router.push("/ride-now")}>
                Change route
              </Button>
              <Button type="button" size="sm" onClick={() => refetch()}>
                Refresh
              </Button>
            </div>
          }
        />
      )}
    </div>
  );
}
