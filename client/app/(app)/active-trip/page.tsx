"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Share2, AlertTriangle, Check } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { useLocationStore } from "@/stores/locationStore";
import { Button } from "@/components/ui/button";
import { RatingBar } from "@/components/ui/rating-bar";
import { BottomSheet, ConfirmSheet } from "@/components/ui/bottom-sheet";
import { LiveTrackingMap } from "@/components/maps/live-tracking-map";
import { EmptyState } from "@/components/ui/empty-state";

interface ActiveTrip {
  id: string;
  status: string;
  pickupAddress?: string;
  dropAddress?: string;
  pickupLat?: number;
  pickupLng?: number;
  dropLat?: number;
  dropLng?: number;
  driver?: { id: string; name: string; avatarUrl?: string };
  fareFinal?: number | string;
  fareEstimate?: number | string;
}

export default function ActiveTripPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { driverPosition } = useLocationStore();
  const [showRating, setShowRating] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");

  const { data: trip, isLoading } = useQuery({
    queryKey: ["active-trip"],
    queryFn: async () => {
      try {
        const res = await api.get(API.rides.upcoming);
        const trips = Array.isArray(res.data) ? res.data : [];
        const active = trips.find(
          (t: ActiveTrip) =>
            t.status === "SEARCHING" ||
            t.status === "DRIVER_ASSIGNED" ||
            t.status === "ARRIVING" ||
            t.status === "IN_PROGRESS"
        );
        return (active ?? null) as ActiveTrip | null;
      } catch {
        return null;
      }
    },
    refetchInterval: 5000,
  });

  const cancelMutation = useMutation({
    mutationFn: (tripId: string) => api.post(API.rides.cancel(tripId)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["active-trip"] });
      queryClient.invalidateQueries({ queryKey: ["rides-upcoming"] });
      setConfirmCancel(false);
      router.push("/dashboard");
    },
  });

  const sosMutation = useMutation({
    mutationFn: () => api.post(API.safety.emergency),
    onSuccess: () => setSosSent(true),
  });

  const shareTripMutation = useMutation({
    mutationFn: (tripId: string) => api.post(API.safety.tripShare(tripId)),
    onSuccess: (res) => {
      const link = res.data?.shareUrl || res.data?.link;
      if (link && navigator.share) {
        navigator.share({ title: "Track my Yaatra ride", url: link }).catch(() => {});
      } else if (link) {
        navigator.clipboard.writeText(link);
        setSharedCopied(true);
        setTimeout(() => setSharedCopied(false), 2500);
      }
    },
  });

  const rateMutation = useMutation({
    mutationFn: ({ tripId, score, cmt }: { tripId: string; score: number; cmt?: string }) =>
      api.post(API.rating.create, { tripId, score, comment: cmt }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rides-history"] });
      setShowRating(false);
      router.push("/dashboard");
    },
  });

  if (isLoading) {
    return (
      <div className="animate-fade-in space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Active Trip</h1>
        <div className="h-56 animate-shimmer rounded-2xl" />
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
          description="When a ride is in progress, live tracking and driver details appear here."
          action={
            <Button type="button" size="sm" onClick={() => router.push("/ride-now")}>
              Book a ride
            </Button>
          }
        />
      </div>
    );
  }

  const pickup = trip.pickupLat && trip.pickupLng ? { lat: trip.pickupLat, lng: trip.pickupLng } : undefined;
  const dropoff = trip.dropLat && trip.dropLng ? { lat: trip.dropLat, lng: trip.dropLng } : undefined;

  const statusLabel =
    trip.status === "SEARCHING"
      ? "Finding a driver..."
      : trip.status === "DRIVER_ASSIGNED"
        ? "Driver assigned"
        : trip.status === "ARRIVING"
          ? "Driver is arriving"
          : trip.status === "IN_PROGRESS"
            ? "Trip in progress"
            : trip.status;

  return (
    <div className="animate-fade-in space-y-4">
      <div className="relative">
        <LiveTrackingMap
          pickup={pickup}
          dropoff={dropoff}
          driverPosition={driverPosition}
          height="240px"
        />
        <div className="absolute bottom-3 left-3 z-10 rounded-xl border border-white/15 bg-black/85 px-3 py-1.5 backdrop-blur-sm">
          <p className="text-xs font-medium text-white">{statusLabel}</p>
        </div>
      </div>

      {trip.driver?.name && (
        <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-sm font-semibold text-white shrink-0">
            {trip.driver.name?.[0] || "D"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white truncate">{trip.driver.name}</p>
            <p className="text-xs text-white/60">Assigned driver</p>
          </div>
          <button
            type="button"
            aria-label="Share live trip link"
            onClick={() => shareTripMutation.mutate(trip.id)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/10 hover:text-white transition-colors touch-target shrink-0"
          >
            {sharedCopied ? <Check className="h-4 w-4 text-emerald-400" /> : <Share2 className="h-4 w-4" />}
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 space-y-2.5">
        {trip.pickupAddress && (
          <div className="flex items-center gap-2.5 text-sm text-white/80">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />
            <span>{trip.pickupAddress}</span>
          </div>
        )}
        {trip.dropAddress && (
          <div className="flex items-center gap-2.5 text-sm text-white/80">
            <span className="h-2 w-2 rounded-full bg-red-400 shrink-0" aria-hidden="true" />
            <span>{trip.dropAddress}</span>
          </div>
        )}
      </div>

      {sosSent && (
        <div role="status" className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          Emergency alert triggered and sent to your saved contacts.
        </div>
      )}

      <div className="flex gap-2.5">
        {trip.status !== "COMPLETED" && trip.status !== "CANCELLED" && (
          <Button
            type="button"
            variant="destructive"
            className="flex-1"
            onClick={() => setConfirmCancel(true)}
          >
            Cancel trip
          </Button>
        )}
        <Button
          type="button"
          className="flex-1"
          loading={sosMutation.isPending}
          onClick={() => {
            navigator.vibrate?.(200);
            sosMutation.mutate();
          }}
        >
          <AlertTriangle className="h-4 w-4" /> Emergency SOS
        </Button>
      </div>

      {trip.status === "COMPLETED" && (
        <Button type="button" className="w-full" size="lg" onClick={() => setShowRating(true)}>
          Rate trip
        </Button>
      )}

      <ConfirmSheet
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onConfirm={() => cancelMutation.mutate(trip.id)}
        title="Cancel active trip"
        description="Are you sure you want to cancel this ride? A cancellation fee may apply if the driver is already nearby."
        confirmLabel="Cancel trip"
        loading={cancelMutation.isPending}
      />

      <BottomSheet open={showRating} onClose={() => setShowRating(false)} title="Rate your trip">
        <div className="space-y-4">
          <RatingBar value={rating} interactive onChange={setRating} size="lg" />
          <div>
            <label htmlFor="trip-rating-comment" className="mb-1.5 block text-sm font-medium text-white/80">
              Feedback (optional)
            </label>
            <textarea
              id="trip-rating-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="How was your ride?"
              className="h-24 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder:text-white/40 focus:border-white/30 focus:outline-none resize-none"
            />
          </div>
          <Button
            type="button"
            className="w-full"
            size="lg"
            loading={rateMutation.isPending}
            onClick={() => rateMutation.mutate({ tripId: trip.id, score: rating, cmt: comment })}
            disabled={rating === 0}
          >
            Submit Rating
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}
