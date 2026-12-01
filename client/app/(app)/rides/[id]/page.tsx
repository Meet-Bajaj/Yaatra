"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, MapPin, Clock, RotateCcw, Flag, XCircle } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { formatINR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmSheet } from "@/components/ui/bottom-sheet";
import { EmptyState } from "@/components/ui/empty-state";

interface RideDetail {
  id: string;
  pickupAddress?: string;
  dropoffAddress?: string;
  dropAddress?: string;
  status: string;
  scheduledFor?: string;
  fare?: number;
  baseFare?: number;
  distanceFare?: number;
  platformFee?: number;
  driver?: { name: string; phone?: string; vehicle?: string };
  createdAt: string;
}

export default function RideDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const rideId = resolvedParams.id;
  const router = useRouter();
  const queryClient = useQueryClient();
  const [confirmCancel, setConfirmCancel] = useState(false);

  const { data: ride, isLoading } = useQuery({
    queryKey: ["ride", rideId],
    queryFn: async () => {
      try {
        const res = await api.get(API.rides.byId(rideId));
        return res.data as RideDetail;
      } catch {
        return null;
      }
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => api.post(API.rides.cancel(rideId)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ride", rideId] });
      queryClient.invalidateQueries({ queryKey: ["rides-upcoming"] });
      setConfirmCancel(false);
    },
  });

  const rebookMutation = useMutation({
    mutationFn: () => api.post(API.rides.rebook(rideId)),
    onSuccess: () => {
      router.push("/ride-now");
    },
  });

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Back to rides"
          onClick={() => router.back()}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-semibold text-white">Ride Details</h1>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="h-36 animate-shimmer rounded-2xl" />
          <div className="h-28 animate-shimmer rounded-2xl" />
        </div>
      ) : ride ? (
        <>
          <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-2.5 min-w-0">
                <div className="flex items-start gap-2.5 text-sm text-white">
                  <MapPin className="h-4 w-4 text-white/50 mt-0.5 shrink-0" />
                  <span>
                    {ride.pickupAddress || "Pickup"} → {ride.dropoffAddress || ride.dropAddress || "Dropoff"}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 text-xs text-white/60 tabular-nums">
                  <Clock className="h-4 w-4 text-white/45 shrink-0" />
                  <span>
                    {ride.scheduledFor
                      ? new Date(ride.scheduledFor).toLocaleString()
                      : new Date(ride.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>
              <Badge
                variant={
                  ride.status === "COMPLETED" || ride.status === "CONFIRMED"
                    ? "success"
                    : ride.status === "CANCELLED"
                      ? "destructive"
                      : "default"
                }
              >
                {ride.status.replace("_", " ")}
              </Badge>
            </div>

            {ride.driver && (
              <div className="border-t border-white/[0.08] pt-3.5">
                <p className="text-xs text-white/55 mb-0.5">Driver</p>
                <p className="text-sm font-medium text-white">
                  {ride.driver.name}
                  {ride.driver.vehicle ? ` · ${ride.driver.vehicle}` : ""}
                </p>
              </div>
            )}
          </div>

          {(ride.fare != null || ride.baseFare != null) && (
            <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-5 space-y-2.5 tabular-nums">
              <h2 className="mb-1 text-xs font-semibold uppercase tracking-wider text-white/55">
                Fare breakdown
              </h2>
              {ride.baseFare != null && (
                <div className="flex justify-between text-sm">
                  <span className="text-white/60">Base fare</span>
                  <span className="text-white">{formatINR(ride.baseFare)}</span>
                </div>
              )}
              {ride.distanceFare != null && (
                <div className="flex justify-between text-sm">
                  <span className="text-white/60">Distance</span>
                  <span className="text-white">{formatINR(ride.distanceFare)}</span>
                </div>
              )}
              {ride.platformFee != null && (
                <div className="flex justify-between text-sm">
                  <span className="text-white/60">Platform fee</span>
                  <span className="text-white">{formatINR(ride.platformFee)}</span>
                </div>
              )}
              <div className="border-t border-white/10 pt-3 flex justify-between items-baseline">
                <span className="text-sm font-semibold text-white">Total</span>
                <span className="text-lg font-semibold text-white">{formatINR(ride.fare || 0)}</span>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {ride.status !== "COMPLETED" && ride.status !== "CANCELLED" && (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="flex w-full items-center gap-3 rounded-xl border border-red-500/25 bg-[#0a0a0c] px-4 py-3.5 text-left text-sm font-medium text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer touch-target"
              >
                <XCircle className="h-4 w-4 shrink-0" />
                Cancel ride
              </button>
            )}
            <button
              type="button"
              onClick={() => rebookMutation.mutate()}
              disabled={rebookMutation.isPending}
              className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0c] px-4 py-3.5 text-left text-sm font-medium text-white/80 hover:bg-white/[0.04] hover:text-white transition-colors disabled:opacity-50 cursor-pointer touch-target"
            >
              <RotateCcw className="h-4 w-4 shrink-0 text-white/55" />
              {rebookMutation.isPending ? "Starting rebook..." : "Rebook this route"}
            </button>
            <button
              type="button"
              onClick={() => router.push(`/safety/report?tripId=${encodeURIComponent(ride.id)}`)}
              className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0c] px-4 py-3.5 text-left text-sm font-medium text-white/80 hover:bg-white/[0.04] hover:text-white transition-colors cursor-pointer touch-target"
            >
              <Flag className="h-4 w-4 shrink-0 text-white/55" />
              Report an issue
            </button>
          </div>
        </>
      ) : (
        <EmptyState
          title="Ride not found"
          description="This ride may have been removed or is no longer available."
          action={
            <Button type="button" size="sm" onClick={() => router.push("/rides")}>
              Back to My Rides
            </Button>
          }
        />
      )}

      <ConfirmSheet
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onConfirm={() => cancelMutation.mutate()}
        title="Cancel this ride"
        description="Are you sure you want to cancel? Free cancellation applies up to 15 minutes before departure."
        confirmLabel="Cancel ride"
        loading={cancelMutation.isPending}
      />
    </div>
  );
}
