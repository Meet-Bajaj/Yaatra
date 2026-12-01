"use client";

import { useState } from "react";
import { Calendar, Pause, Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { formatINR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmSheet } from "@/components/ui/bottom-sheet";
import { EmptyState } from "@/components/ui/empty-state";

interface RoutePoint {
  lat?: number;
  lng?: number;
  address?: string;
}

interface OfferSchedule {
  pickup?: RoutePoint;
  drop?: RoutePoint;
  slots?: Array<{ day?: string; departureTime?: string }>;
}

interface RiderBooking {
  id: string;
  seatCount: number;
  fareTotal: number | string;
  bookingStatus: string;
  instance?: {
    id: string;
    date?: string;
    departureTime?: string;
    ride?: {
      schedule?: OfferSchedule;
      driver?: { user?: { name?: string } };
      vehicle?: { make?: string; model?: string; color?: string };
    };
  };
}

interface DriverOffer {
  id: string;
  status: string;
  schedule?: OfferSchedule;
  pricePerSeat: number | string;
  maxPassengers: number;
  vehicle?: { make?: string; model?: string; color?: string; licensePlate?: string };
}

interface SchedulesResponse {
  asRider?: RiderBooking[];
  asDriver?: DriverOffer[];
}

function formatTime(value?: string): string {
  if (!value) return "";
  return value.includes("T") ? value.slice(11, 16) : value.slice(0, 5);
}

function formatDate(value?: string): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

function routeOf(s?: OfferSchedule): string {
  const from = s?.pickup?.address || "Pickup";
  const to = s?.drop?.address || "Drop";
  return `${from} → ${to}`;
}

export default function SchedulesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["schedules"],
    queryFn: async () => {
      try {
        const res = await api.get(API.rides.schedules);
        return (res.data || {}) as SchedulesResponse;
      } catch {
        return {} as SchedulesResponse;
      }
    },
  });

  const asRider = data?.asRider ?? [];
  const asDriver = data?.asDriver ?? [];

  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      api.patch(API.driver.offerById(id), { status: active ? "PAUSED" : "ACTIVE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["schedules"] }),
  });

  const cancelMutation = useMutation({
    mutationFn: (instanceId: string) => api.post(API.rides.cancelInstance(instanceId)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schedules"] });
      setCancelTargetId(null);
    },
  });

  if (isLoading) {
    return (
      <div className="animate-fade-in space-y-5">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Schedules</h1>
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-28 animate-shimmer rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (asRider.length === 0 && asDriver.length === 0) {
    return (
      <div className="animate-fade-in space-y-5">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Schedules</h1>
        <EmptyState
          icon={<Calendar className="h-6 w-6" />}
          title="No recurring schedules"
          description="Plan a commute to book recurring carpools, or offer a seat as a driver."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button type="button" size="sm" onClick={() => router.push("/plan-commute")}>
                Plan commute
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => router.push("/driver/offer-seat")}>
                Offer a seat
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight text-white">Schedules</h1>

      {asRider.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-white/55">
            Booked commutes
          </h2>
          {asRider.map((booking) => {
            const ride = booking.instance?.ride;
            return (
              <div key={booking.id} className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">{routeOf(ride?.schedule)}</p>
                    <p className="mt-0.5 text-xs text-white/60 tabular-nums">
                      {formatDate(booking.instance?.date)} · {formatTime(booking.instance?.departureTime)}
                    </p>
                    <p className="mt-0.5 text-xs text-white/55">
                      Driver: {ride?.driver?.user?.name || "Assigned soon"}
                      {ride?.vehicle?.make ? ` · ${ride.vehicle.make} ${ride.vehicle.model || ""}` : ""}
                    </p>
                  </div>
                  <Badge
                    variant={
                      booking.bookingStatus === "CONFIRMED"
                        ? "success"
                        : booking.bookingStatus === "PENDING"
                          ? "warning"
                          : "default"
                    }
                  >
                    {booking.bookingStatus}
                  </Badge>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/[0.07]">
                  <p className="text-sm font-semibold text-white tabular-nums">
                    {formatINR(Number(booking.fareTotal))}
                    <span className="text-xs font-normal text-white/55">
                      {" "}· {booking.seatCount} seat{booking.seatCount > 1 ? "s" : ""}
                    </span>
                  </p>
                  {booking.instance?.id && booking.bookingStatus !== "CANCELLED" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() => setCancelTargetId(booking.instance!.id)}
                    >
                      Cancel ride
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {asDriver.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-white/55">
            My offered routes
          </h2>
          {asDriver.map((offer) => {
            const active = offer.status === "ACTIVE";
            const slots = offer.schedule?.slots ?? [];
            const days = slots.map((s) => s.day).filter(Boolean).join(", ");
            const time = slots[0]?.departureTime ? formatTime(slots[0].departureTime) : "";
            return (
              <div key={offer.id} className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">{routeOf(offer.schedule)}</p>
                    <p className="mt-0.5 text-xs text-white/60 tabular-nums">
                      {[days, time].filter(Boolean).join(" · ") || "Schedule"}
                    </p>
                    {offer.vehicle && (
                      <p className="mt-0.5 text-xs text-white/55">
                        {offer.vehicle.make} {offer.vehicle.model || ""}
                        {offer.vehicle.licensePlate ? ` · ${offer.vehicle.licensePlate}` : ""}
                      </p>
                    )}
                  </div>
                  <Badge variant={active ? "success" : "default"}>
                    {active ? "Active" : "Paused"}
                  </Badge>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/[0.07]">
                  <p className="text-sm font-semibold text-white tabular-nums">
                    {formatINR(Number(offer.pricePerSeat))}
                    <span className="text-xs font-normal text-white/55">
                      /seat · {offer.maxPassengers} seats
                    </span>
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={toggleMutation.isPending}
                    onClick={() => toggleMutation.mutate({ id: offer.id, active })}
                  >
                    {active ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {active ? "Pause" : "Resume"}
                  </Button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      <ConfirmSheet
        open={Boolean(cancelTargetId)}
        onClose={() => setCancelTargetId(null)}
        onConfirm={() => {
          if (cancelTargetId) cancelMutation.mutate(cancelTargetId);
        }}
        title="Cancel scheduled ride"
        description="This cancels your seat for this commute occurrence. You can rebook another match anytime."
        confirmLabel="Cancel ride"
        loading={cancelMutation.isPending}
      />
    </div>
  );
}
