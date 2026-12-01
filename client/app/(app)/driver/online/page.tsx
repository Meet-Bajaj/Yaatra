"use client";

import { useState } from "react";
import { Wifi, WifiOff, MapPin } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { cn, formatINR } from "@/lib/utils";

interface EarningsSummary {
  totalEarnings: number;
  todayEarnings: number;
  todayTrips: number;
}

function getZoneFromCoords(lat: number, lng: number): string {
  const grid = Math.floor(lat * 10) + "" + Math.floor(lng * 10);
  return `zone-${grid}`;
}

export default function DriverOnlinePage() {
  const queryClient = useQueryClient();
  const [geoError, setGeoError] = useState<string | null>(null);

  const { data: profile } = useQuery({
    queryKey: ["driver-profile"],
    queryFn: async () => {
      try {
        const res = await api.get(API.driver.profile);
        return res.data as { isOnline?: boolean };
      } catch {
        return { isOnline: false };
      }
    },
  });

  const { data: earnings } = useQuery({
    queryKey: ["driver-earnings"],
    queryFn: async () => {
      try {
        const res = await api.get(API.driver.earnings);
        return res.data as EarningsSummary;
      } catch {
        return null;
      }
    },
  });

  const { data: vehicles = [] } = useQuery({
    queryKey: ["vehicles"],
    queryFn: async () => {
      try {
        const res = await api.get(API.users.vehicles);
        return Array.isArray(res.data) ? res.data : [];
      } catch {
        return [];
      }
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (goOnline: boolean) => {
      if (!goOnline) {
        return api.post(API.driver.goOffline);
      }

      setGeoError(null);

      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error("Geolocation not supported"));
          return;
        }
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        });
      });

      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const zone = getZoneFromCoords(lat, lng);
      const vehicleId = vehicles[0]?.id;

      return api.post(API.driver.goOnline, { lat, lng, zone, vehicleId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-profile"] });
      queryClient.invalidateQueries({ queryKey: ["driver-earnings"] });
    },
    onError: (err: Error) => {
      if (err.message.includes("Geolocation")) {
        setGeoError("Location access is required to go online. Enable browser location and retry.");
      } else {
        setGeoError(err.message || "Could not update online status.");
      }
    },
  });

  const isOnline = profile?.isOnline ?? false;

  return (
    <div className="animate-fade-in space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight text-white">Go Online</h1>

      <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-[#0a0a0c] p-7 text-center">
        <div
          className={cn(
            "mb-5 flex h-20 w-20 items-center justify-center rounded-full transition-colors",
            isOnline ? "bg-white text-black" : "bg-white/[0.06] text-white/55"
          )}
        >
          {isOnline ? <Wifi className="h-8 w-8" /> : <WifiOff className="h-8 w-8" />}
        </div>
        <p className="text-lg font-semibold text-white">
          {isOnline ? "You're online" : "You're offline"}
        </p>
        <p className="mt-1 mb-4 text-sm text-white/60">
          {isOnline
            ? "Visible to nearby riders requesting an on-demand trip"
            : "Share your live location to start receiving ride requests"}
        </p>

        {!isOnline && (
          <div className="mb-4 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-white/60">
            <MapPin className="h-3.5 w-3.5" />
            <span>Browser location required</span>
          </div>
        )}

        {geoError && (
          <p role="alert" className="mb-4 text-xs text-red-400">
            {geoError}
          </p>
        )}

        <Button
          type="button"
          onClick={() => toggleMutation.mutate(!isOnline)}
          variant={isOnline ? "destructive" : "default"}
          size="lg"
          className="w-full max-w-xs"
          loading={toggleMutation.isPending}
        >
          {isOnline ? "Go Offline" : "Go Online"}
        </Button>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-5">
        <h2 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-white/55">
          Today&apos;s summary
        </h2>
        <div className="grid grid-cols-3 gap-4 text-center tabular-nums">
          <div>
            <p className="text-xl font-semibold text-white">{earnings?.todayTrips ?? 0}</p>
            <p className="mt-0.5 text-xs text-white/55">Rides</p>
          </div>
          <div>
            <p className="text-xl font-semibold text-white">{formatINR(earnings?.todayEarnings ?? 0)}</p>
            <p className="mt-0.5 text-xs text-white/55">Today</p>
          </div>
          <div>
            <p className="text-xl font-semibold text-white">{formatINR(earnings?.totalEarnings ?? 0)}</p>
            <p className="mt-0.5 text-xs text-white/55">All time</p>
          </div>
        </div>
      </div>
    </div>
  );
}
