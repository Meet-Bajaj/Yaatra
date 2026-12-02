"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Calendar, Clock, Crosshair, Loader2, Navigation } from "lucide-react";
import { AddressAutocomplete } from "@/components/maps/address-autocomplete";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/authStore";
import { useRideSearchStore } from "@/stores/rideSearchStore";
import { cn } from "@/lib/utils";

export interface SelectedPoint {
  address: string;
  lat: number;
  lng: number;
}

export interface RoutePreviewPreset {
  label: string;
  pickup: SelectedPoint;
  dropoff: SelectedPoint;
}

export const SAMPLE_CORRIDORS: RoutePreviewPreset[] = [
  {
    label: "Indiranagar → Bellandur",
    pickup: { address: "Indiranagar Metro Station, Bengaluru", lat: 12.9784, lng: 77.6408 },
    dropoff: { address: "Ecospace Business Park, Bellandur", lat: 12.9279, lng: 77.6809 },
  },
  {
    label: "Koramangala → Whitefield",
    pickup: { address: "Koramangala 4th Block, Bengaluru", lat: 12.9352, lng: 77.6245 },
    dropoff: { address: "ITPL Main Rd, Whitefield, Bengaluru", lat: 12.985, lng: 77.7364 },
  },
  {
    label: "MG Road → Airport",
    pickup: { address: "MG Road Metro Station, Bengaluru", lat: 12.9756, lng: 77.6066 },
    dropoff: { address: "Kempegowda International Airport", lat: 13.1986, lng: 77.7066 },
  },
];

interface QuickBookConsoleProps {
  onRouteChange?: (pickup: SelectedPoint | null, dropoff: SelectedPoint | null) => void;
}

export function QuickBookConsole({ onRouteChange }: QuickBookConsoleProps) {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const { setPickup: storeSetPickup, setDropoff: storeSetDropoff } = useRideSearchStore();

  const [mode, setMode] = useState<"ride" | "commute">("ride");
  const [pickupText, setPickupText] = useState("");
  const [dropoffText, setDropoffText] = useState("");
  const [pickupPoint, setPickupPoint] = useState<SelectedPoint | null>(null);
  const [dropoffPoint, setDropoffPoint] = useState<SelectedPoint | null>(null);
  const [departureTime, setDepartureTime] = useState("09:00");
  const [geoLoading, setGeoLoading] = useState(false);
  const [statusError, setStatusError] = useState("");

  const applyPickup = (point: SelectedPoint | null) => {
    setPickupPoint(point);
    onRouteChange?.(point, dropoffPoint);
  };

  const applyDropoff = (point: SelectedPoint | null) => {
    setDropoffPoint(point);
    onRouteChange?.(pickupPoint, point);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setStatusError("Location services are unavailable in this browser.");
      return;
    }
    setGeoLoading(true);
    setStatusError("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point = {
          address: "Current Location",
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setPickupText("Current Location");
        applyPickup(point);
        setGeoLoading(false);
      },
      () => {
        setStatusError("Could not detect location. Type an address or pick a corridor below.");
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleApplyCorridor = (corridor: RoutePreviewPreset) => {
    setStatusError("");
    setPickupText(corridor.pickup.address);
    setDropoffText(corridor.dropoff.address);
    setPickupPoint(corridor.pickup);
    setDropoffPoint(corridor.dropoff);
    onRouteChange?.(corridor.pickup, corridor.dropoff);
  };

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickupPoint || !dropoffPoint) {
      setStatusError("Pick a suggested route above or type pickup & destination to continue.");
      return;
    }
    setStatusError("");

    if (mode === "ride") {
      storeSetPickup(pickupPoint);
      storeSetDropoff(dropoffPoint);
      const target = "/ride-now/options";
      router.push(token ? target : `/login?next=${encodeURIComponent(target)}`);
      return;
    }

    const params = new URLSearchParams({
      pickupAddress: pickupPoint.address,
      pickupLat: String(pickupPoint.lat),
      pickupLng: String(pickupPoint.lng),
      dropAddress: dropoffPoint.address,
      dropLat: String(dropoffPoint.lat),
      dropLng: String(dropoffPoint.lng),
      time: departureTime,
    });
    const target = `/plan-commute/matches?${params.toString()}`;
    router.push(token ? target : `/login?next=${encodeURIComponent(target)}`);
  };

  return (
    <form
      onSubmit={handleContinue}
      className="rounded-2xl border border-white/12 bg-[#0a0a0c] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.75)]"
    >
      <div
        role="tablist"
        aria-label="Booking type"
        className="mb-4 inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "ride"}
          onClick={() => setMode("ride")}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-colors cursor-pointer",
            mode === "ride" ? "bg-white text-black" : "text-white/65 hover:text-white"
          )}
        >
          <Navigation className="h-3.5 w-3.5" />
          Ride Now
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "commute"}
          onClick={() => setMode("commute")}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-colors cursor-pointer",
            mode === "commute" ? "bg-white text-black" : "text-white/65 hover:text-white"
          )}
        >
          <Calendar className="h-3.5 w-3.5" />
          Plan Commute
        </button>
      </div>

      <div className="relative space-y-3">
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <AddressAutocomplete
              value={pickupText}
              onChange={(val) => {
                setPickupText(val);
                if (!val) applyPickup(null);
              }}
              onPlaceSelect={(place) => {
                setStatusError("");
                applyPickup(place);
              }}
              placeholder="Enter pickup location"
              icon={<span className="h-2.5 w-2.5 rounded-full border-2 border-white bg-black shrink-0" />}
            />
          </div>
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={geoLoading}
            title="Use current GPS location"
            aria-label="Use current GPS location"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/75 hover:border-white/25 hover:text-white transition-colors cursor-pointer"
          >
            {geoLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />}
          </button>
        </div>

        <AddressAutocomplete
          value={dropoffText}
          onChange={(val) => {
            setDropoffText(val);
            if (!val) applyDropoff(null);
          }}
          onPlaceSelect={(place) => {
            setStatusError("");
            applyDropoff(place);
          }}
          placeholder="Enter destination"
          icon={<span className="h-2.5 w-2.5 rounded-full bg-white shrink-0" />}
        />

        {mode === "commute" && (
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-white/70">
              <Clock className="h-3.5 w-3.5" />
              Departure time
            </span>
            <input
              type="time"
              value={departureTime}
              onChange={(e) => setDepartureTime(e.target.value)}
              aria-label="Departure time"
              className="bg-transparent text-xs font-medium text-white tabular-nums focus:outline-none [color-scheme:dark]"
            />
          </div>
        )}
      </div>

      <div className="mt-3.5 space-y-1.5">
        <p className="text-[11px] font-medium text-white/45">Quick Bengaluru routes</p>
        <div className="flex flex-wrap items-center gap-1.5">
          {SAMPLE_CORRIDORS.map((corridor) => (
            <button
              key={corridor.label}
              type="button"
              onClick={() => handleApplyCorridor(corridor)}
              className={cn(
                "rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap",
                pickupPoint?.address === corridor.pickup.address &&
                  dropoffPoint?.address === corridor.dropoff.address
                  ? "border-white/40 bg-white/10 text-white"
                  : "border-white/10 bg-white/[0.02] text-white/65 hover:border-white/25 hover:text-white"
              )}
            >
              {corridor.label}
            </button>
          ))}
        </div>
      </div>

      {statusError && (
        <p role="alert" className="mt-3 text-xs text-red-400">
          {statusError}
        </p>
      )}

      <div className="mt-4 flex items-center gap-3">
        <Button type="submit" size="lg" className="flex-1">
          {mode === "ride" ? "See Available Rides" : "Find Commute Matches"}
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </form>
  );
}
