"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Loader2, MapPin, Calendar, User } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/utils";

function ConfirmContent() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  const instanceId = searchParams.get("instanceId") || "";
  const driverName = searchParams.get("driverName") || "Driver";
  const price = Number(searchParams.get("price") || 0);
  const when = searchParams.get("when") || "";
  const pickupAddress = searchParams.get("pickupAddress") || "";
  const dropAddress = searchParams.get("dropAddress") || "";

  const [confirmed, setConfirmed] = useState(false);

  const bookMutation = useMutation({
    mutationFn: () =>
      api.post(API.rides.book, {
        type: "SCHEDULED",
        instanceId,
        seats: 1,
        pickupAddress,
        dropAddress,
        paymentMethod: "WALLET",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schedules"] });
      queryClient.invalidateQueries({ queryKey: ["rides-upcoming"] });
      setConfirmed(true);
      setTimeout(() => router.push("/schedules"), 1200);
    },
  });

  if (confirmed) {
    return (
      <div className="animate-fade-in flex flex-col items-center justify-center py-20 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-white">
          <Check className="h-8 w-8 text-black" />
        </div>
        <h1 className="mb-1.5 text-xl font-semibold text-white">Commute booked</h1>
        <p className="text-sm text-white/60">Redirecting to your schedules...</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Back to matches"
          onClick={() => router.back()}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-semibold text-white">Confirm Commute</h1>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-5 space-y-3">
        <div className="flex justify-between gap-4 text-sm">
          <span className="flex items-center gap-2 text-white/60">
            <User className="h-4 w-4" /> Driver
          </span>
          <span className="text-white font-medium">{driverName}</span>
        </div>
        <div className="flex justify-between gap-4 text-sm">
          <span className="flex items-center gap-2 text-white/60 shrink-0">
            <MapPin className="h-4 w-4" /> Route
          </span>
          <span className="text-right text-white">
            {pickupAddress || "—"} → {dropAddress || "—"}
          </span>
        </div>
        <div className="flex justify-between gap-4 text-sm">
          <span className="flex items-center gap-2 text-white/60">
            <Calendar className="h-4 w-4" /> Schedule
          </span>
          <span className="text-white tabular-nums">{when || "—"}</span>
        </div>
        <div className="flex justify-between gap-4 text-sm">
          <span className="text-white/60">Seats</span>
          <span className="text-white tabular-nums">1</span>
        </div>
        <div className="border-t border-white/10 pt-3 flex justify-between items-baseline">
          <span className="text-sm font-semibold text-white">Total per ride</span>
          <span className="text-lg font-semibold text-white tabular-nums">{formatINR(price)}</span>
        </div>
      </div>

      {!instanceId && (
        <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          Missing carpool details. Go back and select a match again.
        </div>
      )}
      {bookMutation.isError && (
        <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          Could not book this seat. It may already be taken or your wallet balance is low.
        </div>
      )}

      <Button
        type="button"
        onClick={() => bookMutation.mutate()}
        className="w-full"
        size="lg"
        loading={bookMutation.isPending}
        disabled={!instanceId}
      >
        Confirm Commute
      </Button>
    </div>
  );
}

export default function PlanCommuteConfirmPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-white/50" />
        </div>
      }
    >
      <ConfirmContent />
    </Suspense>
  );
}
