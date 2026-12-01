"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CreditCard, Wallet, ShieldCheck, Check, Users, Clock } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { useRideSearchStore } from "@/stores/rideSearchStore";
import { haversineKm } from "@/lib/ride-search";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn, formatINR } from "@/lib/utils";

interface PriceEstimate {
  baseFare: number;
  distanceFare: number;
  timeFare?: number;
  commission: number;
  totalFare: number;
  distanceKm?: number;
}

const paymentMethods = [
  { id: "wallet", label: "Yaatra Wallet", icon: Wallet },
  { id: "upi", label: "UPI", icon: CreditCard },
  { id: "card", label: "Credit or Debit Card", icon: CreditCard },
];

export default function RideConfirmPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { pickup, dropoff, selectedRide } = useRideSearchStore();
  const [selectedPayment, setSelectedPayment] = useState("wallet");

  const distanceKm =
    selectedRide?.distanceKm ??
    (pickup && dropoff
      ? Math.round(haversineKm(pickup.lat, pickup.lng, dropoff.lat, dropoff.lng) * 10) / 10
      : 0);
  const durationMin = Math.max(5, Math.round(distanceKm * 3));
  const isCarpool = selectedRide?.type === "carpool";

  const { data: pricing, isLoading: pricingLoading } = useQuery({
    queryKey: ["pricing-estimate", distanceKm, durationMin, isCarpool, selectedRide?.fare],
    queryFn: async () => {
      try {
        const params = new URLSearchParams({
          type: isCarpool ? "CARPOOL" : "PROFESSIONAL",
          distanceKm: String(distanceKm),
          durationMin: String(durationMin),
          surgeMultiplier: "1",
          seats: "1",
        });
        if (isCarpool && selectedRide?.fare) params.set("pricePerSeat", String(selectedRide.fare));
        const res = await api.get(`${API.pricing.estimate}?${params.toString()}`);
        return res.data as PriceEstimate;
      } catch {
        return null;
      }
    },
    enabled: distanceKm > 0,
  });

  const bookMutation = useMutation({
    mutationFn: async () => {
      const base = {
        seats: 1,
        paymentMethod: selectedPayment.toUpperCase(),
        pickupAddress: pickup?.address || "",
        dropAddress: dropoff?.address || "",
      };
      const payload =
        selectedRide?.kind === "SCHEDULED"
          ? {
              ...base,
              type: "SCHEDULED" as const,
              instanceId: selectedRide.instanceId,
            }
          : {
              ...base,
              type: "ON_DEMAND" as const,
              pickupLat: pickup?.lat,
              pickupLng: pickup?.lng,
              dropLat: dropoff?.lat,
              dropLng: dropoff?.lng,
            };
      return api.post(API.rides.book, payload);
    },
    onSuccess: () => {
      if (selectedRide?.kind === "SCHEDULED") {
        queryClient.invalidateQueries({ queryKey: ["schedules"] });
        router.push("/schedules");
      } else {
        queryClient.invalidateQueries({ queryKey: ["active-trip"] });
        router.push("/active-trip");
      }
    },
  });

  const total = pricing?.totalFare ?? selectedRide?.fare ?? 0;
  const routeLine = pickup && dropoff ? `${pickup.address} → ${dropoff.address}` : null;

  if (!pickup || !dropoff) {
    return (
      <div className="animate-fade-in space-y-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Go back"
            onClick={() => router.back()}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-semibold text-white">Confirm Booking</h1>
        </div>
        <p className="text-sm text-white/60">No route selected. Choose a ride first to review your fare.</p>
        <Button type="button" className="w-full" onClick={() => router.push("/ride-now")}>
          Back to Ride Now
        </Button>
      </div>
    );
  }

  const bookingError =
    (bookMutation.error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
    "Could not confirm this booking. Check your wallet balance or try another ride.";

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Back to options"
          onClick={() => router.back()}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-semibold text-white">Confirm Booking</h1>
      </div>

      {/* Trip summary */}
      <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-sm font-semibold text-white shrink-0">
              {selectedRide?.driverName?.[0] || "D"}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {selectedRide?.driverName || "Selected ride"}
              </p>
              {selectedRide?.vehicle && (
                <p className="text-xs text-white/55 truncate">{selectedRide.vehicle}</p>
              )}
            </div>
          </div>
          {selectedRide && (
            <Badge variant={selectedRide.type === "carpool" ? "carpool" : "pro"}>
              {selectedRide.type === "carpool" ? "Carpool" : "Pro"}
            </Badge>
          )}
        </div>
        {routeLine && <p className="text-sm text-white/70">{routeLine}</p>}
        <div className="flex flex-wrap items-center gap-4 text-xs text-white/60 tabular-nums">
          {selectedRide?.eta != null && (
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> {selectedRide.eta} min away
            </span>
          )}
          {distanceKm > 0 && <span>{distanceKm} km</span>}
          {selectedRide?.seats != null && (
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" /> {selectedRide.seats} seat{selectedRide.seats === 1 ? "" : "s"}
            </span>
          )}
          {selectedRide?.departure && <span>{selectedRide.departure}</span>}
        </div>
      </div>

      {/* Fare breakdown */}
      <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-5">
        <h2 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-white/55">
          Fare breakdown
        </h2>
        {pricingLoading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-5 animate-shimmer rounded" />
            ))}
          </div>
        ) : pricing ? (
          <div className="space-y-2.5 tabular-nums">
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Base fare</span>
              <span className="text-white">{formatINR(pricing.baseFare)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Distance ({distanceKm} km)</span>
              <span className="text-white">{formatINR(pricing.distanceFare)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Platform fee</span>
              <span className="text-white">{formatINR(pricing.commission)}</span>
            </div>
            <div className="border-t border-white/10 pt-3 mt-1 flex justify-between items-baseline">
              <span className="text-sm font-semibold text-white">Total</span>
              <span className="text-lg font-semibold text-white">{formatINR(pricing.totalFare)}</span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-white/60">Fare estimate unavailable right now.</p>
        )}
      </div>

      {/* Payment method */}
      <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-5">
        <h2 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-white/55">
          Payment method
        </h2>
        <div className="space-y-2" role="radiogroup" aria-label="Payment method">
          {paymentMethods.map((method) => {
            const Icon = method.icon;
            const selected = selectedPayment === method.id;
            return (
              <button
                key={method.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setSelectedPayment(method.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                  selected
                    ? "border-white bg-white/[0.06]"
                    : "border-white/10 hover:border-white/25"
                )}
              >
                <Icon className="h-4 w-4 text-white/65 shrink-0" />
                <span className="flex-1 text-sm font-medium text-white">{method.label}</span>
                {selected && <Check className="h-4 w-4 text-white shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-white/[0.08] bg-[#0a0a0c] px-4 py-3">
        <ShieldCheck className="h-4 w-4 text-white/55 mt-0.5 shrink-0" />
        <p className="text-xs text-white/60 leading-relaxed">
          Free cancellation up to 15 minutes before departure. Late cancellations incur a small fee.
        </p>
      </div>

      {bookMutation.isError && (
        <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {bookingError}
        </div>
      )}

      <Button
        type="button"
        onClick={() => bookMutation.mutate()}
        className="w-full tabular-nums"
        size="lg"
        loading={bookMutation.isPending}
        disabled={pricingLoading || !pricing || !selectedRide}
      >
        Confirm &amp; Pay {formatINR(total)}
      </Button>
    </div>
  );
}
