"use client";

import { ShieldCheck, Users, Car } from "lucide-react";
import { haversineKm } from "@/lib/ride-search";
import { SAMPLE_CORRIDORS, type SelectedPoint } from "./quick-book-console";

interface RouteVisualizerProps {
  pickup: SelectedPoint | null;
  dropoff: SelectedPoint | null;
}

export function RouteVisualizer({ pickup, dropoff }: RouteVisualizerProps) {
  const activePickup = pickup ?? SAMPLE_CORRIDORS[0].pickup;
  const activeDropoff = dropoff ?? SAMPLE_CORRIDORS[0].dropoff;
  const isDefaultPreview = !pickup || !dropoff;

  const rawKm = haversineKm(
    activePickup.lat,
    activePickup.lng,
    activeDropoff.lat,
    activeDropoff.lng
  );
  const distanceKm = Math.max(2.4, Math.round(rawKm * 1.25 * 10) / 10);
  const durationMin = Math.max(10, Math.round(distanceKm * 2.7));
  const proFare = Math.round(45 + distanceKm * 16);
  const carpoolPerSeat = Math.round(25 + distanceKm * 7.5);

  const shortLabel = (addr: string) => {
    const first = addr.split(",")[0]?.trim() || addr;
    return first.length > 24 ? `${first.slice(0, 22)}...` : first;
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/12 bg-[#0a0a0c]">
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero-ride.jpg"
          alt="Yaatra urban ride approaching pickup at dusk along an illuminated metro boulevard"
          className="h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-black/15"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-black/45 via-transparent to-transparent"
        />
      </div>

      <div className="relative -mt-20 mx-5 mb-5 rounded-2xl border border-white/12 bg-[#09090b]/95 p-4 backdrop-blur-md">
        <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-white/55">
              {isDefaultPreview ? "Sample Bengaluru corridor" : "Selected route preview"}
            </p>
            <p className="mt-0.5 truncate text-sm font-medium text-white">
              {shortLabel(activePickup.address)} <span className="text-white/40 mx-1">→</span>{" "}
              {shortLabel(activeDropoff.address)}
            </p>
          </div>
          <div className="shrink-0 text-right tabular-nums">
            <p className="text-sm font-semibold text-white">{distanceKm.toFixed(1)} km</p>
            <p className="text-[11px] text-white/55">~{durationMin} min</p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
            <div className="flex items-center justify-between text-xs text-white/60">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-emerald-400" />
                Carpool seat
              </span>
              <span className="text-[10px] font-medium text-emerald-400">Save ~50%</span>
            </div>
            <p className="mt-1 text-base font-semibold text-white tabular-nums">
              ~₹{carpoolPerSeat}
              <span className="text-xs font-normal text-white/50"> / seat</span>
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
            <div className="flex items-center justify-between text-xs text-white/60">
              <span className="inline-flex items-center gap-1.5">
                <Car className="h-3.5 w-3.5 text-blue-400" />
                Direct cab
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] text-white/60">
                <ShieldCheck className="h-3 w-3 text-white/70" />
                KYC
              </span>
            </div>
            <p className="mt-1 text-base font-semibold text-white tabular-nums">
              ~₹{proFare}
              <span className="text-xs font-normal text-white/50"> est.</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
