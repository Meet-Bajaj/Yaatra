"use client";

import { useState } from "react";
import Link from "next/link";
import { Pause, Play, Trash2, Calendar, Plus } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { formatINR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmSheet } from "@/components/ui/bottom-sheet";
import { EmptyState } from "@/components/ui/empty-state";

interface RawOffer {
  id: string;
  status: string;
  schedule?: {
    pickup?: { address?: string };
    drop?: { address?: string };
    slots?: Array<{ day?: string; departureTime?: string }>;
  };
  pricePerSeat: number | string;
  maxPassengers: number;
  womenOnly?: boolean;
  vehicle?: { make?: string; model?: string; color?: string; licensePlate?: string };
  instances?: Array<{ id: string; date?: string; status?: string }>;
}

interface Offer {
  id: string;
  route: string;
  scheduleLine: string;
  seats: number;
  price: number;
  active: boolean;
  upcoming: number;
}

function formatTime(value?: string): string {
  if (!value) return "";
  return value.includes("T") ? value.slice(11, 16) : value.slice(0, 5);
}

function mapOffer(raw: RawOffer): Offer {
  const slots = raw.schedule?.slots ?? [];
  const days = slots.map((s) => s.day).filter(Boolean) as string[];
  const time = slots[0]?.departureTime ? formatTime(slots[0].departureTime) : "";
  return {
    id: raw.id,
    route: `${raw.schedule?.pickup?.address || "Pickup"} → ${raw.schedule?.drop?.address || "Drop"}`,
    scheduleLine: [days.join(", "), time].filter(Boolean).join(" · "),
    seats: raw.maxPassengers,
    price: Number(raw.pricePerSeat),
    active: raw.status === "ACTIVE",
    upcoming: (raw.instances ?? []).length,
  };
}

export default function DriverOffersPage() {
  const queryClient = useQueryClient();
  const [deleteTarget, setDeleteTarget] = useState<Offer | null>(null);

  const { data: offers = [], isLoading } = useQuery({
    queryKey: ["driver-offers"],
    queryFn: async () => {
      try {
        const res = await api.get(API.driver.offers);
        const raw = Array.isArray(res.data) ? (res.data as RawOffer[]) : [];
        return raw.map(mapOffer);
      } catch {
        return [];
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(API.driver.offerById(id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-offers"] });
      setDeleteTarget(null);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      api.patch(API.driver.offerById(id), { status: active ? "PAUSED" : "ACTIVE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["driver-offers"] }),
  });

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-white">My Offers</h1>
        <Link
          href="/driver/offer-seat"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white px-4 text-sm font-medium text-black hover:bg-white/90 transition-colors"
        >
          <Plus className="h-4 w-4" /> Offer a seat
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-28 animate-shimmer rounded-2xl" />
          ))}
        </div>
      ) : offers.length > 0 ? (
        <div className="space-y-3">
          {offers.map((offer) => (
            <div key={offer.id} className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white truncate">{offer.route}</p>
                  <p className="mt-0.5 text-xs text-white/60">{offer.scheduleLine}</p>
                </div>
                <Badge variant={offer.active ? "success" : "default"}>
                  {offer.active ? "Active" : "Paused"}
                </Badge>
              </div>

              <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-white/60 tabular-nums">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" /> {offer.upcoming} upcoming
                </span>
                <span>{offer.seats} seats</span>
                <span>{formatINR(offer.price)}/seat</span>
              </div>

              <div className="flex gap-2 pt-3 border-t border-white/[0.07]">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={toggleMutation.isPending}
                  onClick={() => toggleMutation.mutate({ id: offer.id, active: offer.active })}
                >
                  {offer.active ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {offer.active ? "Pause" : "Resume"}
                </Button>
                <button
                  type="button"
                  aria-label="Delete offer"
                  onClick={() => setDeleteTarget(offer)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-red-300/80 hover:bg-red-500/15 hover:text-red-300 transition-colors touch-target"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No carpool offers yet"
          description="Publish your daily commute route to share empty seats with riders."
          action={
            <Link
              href="/driver/offer-seat"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white px-4 text-sm font-medium text-black hover:bg-white/90 transition-colors"
            >
              Offer a seat
            </Link>
          }
        />
      )}

      <ConfirmSheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
        title="Delete carpool offer"
        description={`Delete "${deleteTarget?.route}"? Upcoming scheduled rides on this offer will be cancelled.`}
        confirmLabel="Delete offer"
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
