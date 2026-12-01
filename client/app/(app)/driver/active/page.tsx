"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Phone, Share2, Check } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { useLocationStore } from "@/stores/locationStore";
import { useDriverLocation } from "@/hooks/use-driver-location";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LiveTrackingMap } from "@/components/maps/live-tracking-map";

interface ActiveTrip {
  id: string;
  pickupAddress?: string;
  dropAddress?: string;
  rider?: { id: string; name: string; phone?: string };
  status: string;
  pickupLat?: number;
  pickupLng?: number;
  dropLat?: number;
  dropLng?: number;
}

export default function DriverActivePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { driverPosition } = useLocationStore();
  const [tripId, setTripId] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  useDriverLocation(tripId);

  const { data: trip, isLoading } = useQuery({
    queryKey: ["driver-active-trip"],
    queryFn: async () => {
      try {
        const res = await api.get(API.driver.requests);
        const trips = Array.isArray(res.data) ? res.data : [];
        const active = trips.find(
          (t: ActiveTrip) =>
            t.status === "DRIVER_ASSIGNED" || t.status === "ARRIVING" || t.status === "IN_PROGRESS"
        );
        if (active) setTripId(active.id);
        return (active ?? null) as ActiveTrip | null;
      } catch {
        return null;
      }
    },
    refetchInterval: 5000,
  });

  const arriveMutation = useMutation({
    mutationFn: (id: string) => api.post(`/driver/trips/${id}/arrive`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["driver-active-trip"] }),
  });

  const completeMutation = useMutation({
    mutationFn: (id: string) => api.post(`/driver/trips/${id}/complete`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-active-trip"] });
      queryClient.invalidateQueries({ queryKey: ["driver-earnings"] });
    },
  });

  const shareMutation = useMutation({
    mutationFn: (id: string) => api.post(API.safety.tripShare(id)),
    onSuccess: (res) => {
      const link = res.data?.shareUrl || res.data?.link;
      if (link && navigator.share) {
        navigator.share({ title: "Trip location", url: link }).catch(() => {});
      } else if (link) {
        navigator.clipboard.writeText(link);
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2500);
      }
    },
  });

  if (isLoading) {
    return (
      <div className="animate-fade-in space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Active Trip</h1>
        <div className="h-48 animate-shimmer rounded-2xl" />
        <div className="h-24 animate-shimmer rounded-2xl" />
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="animate-fade-in space-y-5">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Active Trip</h1>
        <EmptyState
          title="No active trip"
          description="Accepted ride requests appear here while in progress."
          action={
            <Button type="button" size="sm" onClick={() => router.push("/driver/requests")}>
              View requests
            </Button>
          }
        />
      </div>
    );
  }

  const pickup =
    trip.pickupLat && trip.pickupLng
      ? { lat: trip.pickupLat, lng: trip.pickupLng }
      : { lat: 12.9352, lng: 77.6245 };
  const dropoff =
    trip.dropLat && trip.dropLng
      ? { lat: trip.dropLat, lng: trip.dropLng }
      : { lat: 12.9716, lng: 77.5946 };

  return (
    <div className="animate-fade-in space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight text-white">Active Trip</h1>

      <LiveTrackingMap
        pickup={pickup}
        dropoff={dropoff}
        driverPosition={driverPosition}
        height="210px"
      />

      <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 space-y-3">
        <div className="flex items-start gap-2.5 text-sm text-white/80">
          <MapPin className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
          <span>Pickup: {trip.pickupAddress || "—"}</span>
        </div>
        <div className="flex items-start gap-2.5 text-sm text-white/80">
          <MapPin className="h-4 w-4 text-red-400 mt-0.5 shrink-0" />
          <span>Dropoff: {trip.dropAddress || "—"}</span>
        </div>
        <div className="border-t border-white/[0.08] pt-3">
          <p className="text-sm font-medium text-white">{trip.rider?.name || "Rider"}</p>
          {trip.rider?.phone && (
            <p className="text-xs text-white/60 tabular-nums">{trip.rider.phone}</p>
          )}
        </div>
      </div>

      <div className="flex gap-2.5">
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          onClick={() => shareMutation.mutate(trip.id)}
        >
          <Share2 className="h-4 w-4" />
          {copiedShare ? "Link copied" : "Share trip"}
        </Button>
        {trip.rider?.phone ? (
          <a
            href={`tel:${trip.rider.phone}`}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.02] px-5 text-sm font-medium text-white hover:bg-white/[0.07] transition-colors"
          >
            <Phone className="h-4 w-4" /> Call rider
          </a>
        ) : (
          <Button type="button" variant="outline" className="flex-1" disabled>
            <Phone className="h-4 w-4" /> Call rider
          </Button>
        )}
      </div>

      {trip.status === "DRIVER_ASSIGNED" && (
        <Button
          type="button"
          size="lg"
          className="w-full"
          loading={arriveMutation.isPending}
          onClick={() => arriveMutation.mutate(trip.id)}
        >
          <Check className="h-4 w-4" /> Mark Arrived
        </Button>
      )}
      {(trip.status === "ARRIVING" || trip.status === "IN_PROGRESS") && (
        <Button
          type="button"
          size="lg"
          className="w-full"
          loading={completeMutation.isPending}
          onClick={() => completeMutation.mutate(trip.id)}
        >
          <Check className="h-4 w-4" /> Complete Trip
        </Button>
      )}
    </div>
  );
}
