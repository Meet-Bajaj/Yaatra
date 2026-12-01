"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Navigation, Briefcase, Search, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useRideSearchStore } from "@/stores/rideSearchStore";
import { Button } from "@/components/ui/button";
import { AddressAutocomplete } from "@/components/maps/address-autocomplete";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";

export default function RideNowPage() {
  const router = useRouter();
  const { pickup, dropoff, setPickup, setDropoff } = useRideSearchStore();
  const [pickupInput, setPickupInput] = useState(pickup?.address || "");
  const [dropoffInput, setDropoffInput] = useState(dropoff?.address || "");
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState("");

  const { data: savedPlaces = [] } = useQuery({
    queryKey: ["places"],
    queryFn: async () => {
      try {
        const res = await api.get(API.users.places);
        const data = res.data;
        return (Array.isArray(data) ? data : []) as Array<{
          id: string;
          label: string;
          name: string;
          address: string;
          lat: number;
          lng: number;
        }>;
      } catch {
        return [];
      }
    },
  });

  const handleSearch = () => {
    if (!pickupInput || !dropoffInput || !pickup || !dropoff) return;
    router.push("/ride-now/options");
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoError("Location access is unavailable in this browser.");
      return;
    }
    setGeoLoading(true);
    setGeoError("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setPickupInput("Current Location");
        setPickup({ address: "Current Location", lat: latitude, lng: longitude });
        setGeoLoading(false);
      },
      () => {
        setGeoError("Could not read your location. Enter a pickup address instead.");
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const canSearch = Boolean(pickupInput && dropoffInput && pickup?.lat && dropoff?.lat);

  return (
    <div className="animate-fade-in space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">Ride Now</h1>
        <p className="mt-0.5 text-sm text-white/60">Enter your pickup and destination</p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 space-y-3">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-white bg-black shrink-0" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <AddressAutocomplete
              value={pickupInput}
              onChange={setPickupInput}
              onPlaceSelect={(place) => setPickup(place)}
              placeholder="Pickup location"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-white shrink-0" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <AddressAutocomplete
              value={dropoffInput}
              onChange={setDropoffInput}
              onPlaceSelect={(place) => setDropoff(place)}
              placeholder="Where to?"
            />
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={handleUseCurrentLocation}
        disabled={geoLoading}
        className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0c] p-3.5 text-left transition-colors hover:border-white/20 hover:bg-white/[0.04] touch-target cursor-pointer"
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white shrink-0">
          {geoLoading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Navigation className="h-5 w-5" />
          )}
        </div>
        <div>
          <p className="text-sm font-medium text-white">Use current location</p>
          <p className="text-xs text-white/60">Fill pickup automatically with GPS</p>
        </div>
      </button>

      {geoError && (
        <p role="alert" className="text-xs text-red-400">
          {geoError}
        </p>
      )}

      {savedPlaces.length > 0 && (
        <section>
          <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-white/50">
            Saved places
          </h2>
          <div className="space-y-2">
            {savedPlaces.map((place) => (
              <button
                key={place.id}
                type="button"
                onClick={() => {
                  setDropoffInput(place.address);
                  setDropoff({ address: place.address, lat: place.lat, lng: place.lng });
                }}
                className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0c] p-3.5 text-left transition-colors hover:border-white/20 hover:bg-white/[0.04] touch-target cursor-pointer"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.07] text-white/70 shrink-0">
                  {place.label.toLowerCase() === "work" || place.label.toLowerCase() === "office" ? (
                    <Briefcase className="h-4 w-4" />
                  ) : (
                    <MapPin className="h-4 w-4" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{place.name}</p>
                  <p className="text-xs text-white/60 truncate">{place.address}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      <Button
        type="button"
        onClick={handleSearch}
        className="w-full"
        size="lg"
        disabled={!canSearch}
      >
        <Search className="h-4 w-4" />
        Find Rides
      </Button>
    </div>
  );
}
