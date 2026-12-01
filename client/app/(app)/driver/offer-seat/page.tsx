"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Car, Clock } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AddressAutocomplete } from "@/components/maps/address-autocomplete";
import { cn, formatINR } from "@/lib/utils";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const DAY_MAP: Record<string, string> = {
  Mon: "MONDAY",
  Tue: "TUESDAY",
  Wed: "WEDNESDAY",
  Thu: "THURSDAY",
  Fri: "FRIDAY",
  Sat: "SATURDAY",
  Sun: "SUNDAY",
};

interface Vehicle {
  id: string;
  make?: string;
  model?: string;
  color?: string;
  licensePlate?: string;
}

export default function OfferSeatPage() {
  const router = useRouter();
  const [homeAddress, setHomeAddress] = useState("");
  const [workAddress, setWorkAddress] = useState("");
  const [homeCoords, setHomeCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [workCoords, setWorkCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [departureTime, setDepartureTime] = useState("09:00");
  const [selectedDays, setSelectedDays] = useState<string[]>(["Mon", "Tue", "Wed", "Thu", "Fri"]);
  const [seats, setSeats] = useState(2);
  const [pricePerSeat, setPricePerSeat] = useState(80);
  const [womenOnly, setWomenOnly] = useState(false);
  const [vehicleId, setVehicleId] = useState<string>("");

  const { data: vehicles = [] } = useQuery({
    queryKey: ["vehicles"],
    queryFn: async () => {
      try {
        const res = await api.get(API.users.vehicles);
        return (Array.isArray(res.data) ? res.data : []) as Vehicle[];
      } catch {
        return [];
      }
    },
  });

  const effectiveVehicleId = vehicleId || vehicles[0]?.id || "";

  const publishMutation = useMutation({
    mutationFn: () => {
      if (!homeCoords || !workCoords) throw new Error("Select both home and work addresses.");
      return api.post(API.driver.offer, {
        pickup: { lat: homeCoords.lat, lng: homeCoords.lng, address: homeAddress },
        drop: { lat: workCoords.lat, lng: workCoords.lng, address: workAddress },
        schedule: selectedDays.map((d) => ({ day: DAY_MAP[d], departureTime })),
        seats,
        pricePerSeat,
        womenOnly,
        vehicleId: effectiveVehicleId,
      });
    },
    onSuccess: () => {
      router.push("/driver/offers");
    },
  });

  const toggleDay = (day: string) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const canPublish = Boolean(
    homeAddress &&
      workAddress &&
      homeCoords &&
      workCoords &&
      selectedDays.length > 0 &&
      effectiveVehicleId &&
      pricePerSeat >= 10 &&
      pricePerSeat <= 500
  );

  const publishError =
    (publishMutation.error as { response?: { data?: { message?: string } } })?.response?.data
      ?.message || "Could not publish this carpool offer. Check your inputs and try again.";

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
        <div>
          <h1 className="text-xl font-semibold text-white">Offer a Seat</h1>
          <p className="text-xs text-white/60">Publish your recurring commute route</p>
        </div>
      </div>

      {/* Route */}
      <section className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-white/55">Route</h2>
        <div>
          <span className="mb-1.5 block text-sm font-medium text-white/80">Start address</span>
          <AddressAutocomplete
            value={homeAddress}
            onChange={setHomeAddress}
            onPlaceSelect={(place) => {
              setHomeAddress(place.address);
              setHomeCoords({ lat: place.lat, lng: place.lng });
            }}
            placeholder="Search home or start address"
          />
        </div>
        <div>
          <span className="mb-1.5 block text-sm font-medium text-white/80">Destination</span>
          <AddressAutocomplete
            value={workAddress}
            onChange={setWorkAddress}
            onPlaceSelect={(place) => {
              setWorkAddress(place.address);
              setWorkCoords({ lat: place.lat, lng: place.lng });
            }}
            placeholder="Search work or drop address"
          />
        </div>
      </section>

      {/* Schedule */}
      <section className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-white/55">Schedule</h2>
        <div>
          <span className="mb-2 block text-sm font-medium text-white/80">Repeat days</span>
          <div className="flex flex-wrap gap-1.5">
            {days.map((day) => {
              const active = selectedDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleDay(day)}
                  className={cn(
                    "h-10 min-w-[44px] rounded-xl px-2.5 text-xs font-medium transition-colors cursor-pointer",
                    active
                      ? "bg-white text-black"
                      : "border border-white/10 bg-white/[0.04] text-white/65 hover:border-white/25 hover:text-white"
                  )}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="offer-departure-time" className="mb-1.5 block text-sm font-medium text-white/80">
            Departure time
          </label>
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 h-11">
            <Clock className="h-4 w-4 text-white/50 shrink-0" />
            <input
              id="offer-departure-time"
              type="time"
              value={departureTime}
              onChange={(e) => setDepartureTime(e.target.value)}
              className="flex-1 bg-transparent text-sm text-white focus:outline-none tabular-nums"
            />
          </div>
        </div>
      </section>

      {/* Vehicle & Pricing */}
      <section className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-white/55">
          Vehicle &amp; pricing
        </h2>

        <div>
          <span className="mb-1.5 block text-sm font-medium text-white/80">Vehicle</span>
          {vehicles.length === 0 ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3">
              <p className="text-xs text-amber-200">Add a vehicle before publishing an offer.</p>
              <Link
                href="/driver/vehicles"
                className="text-xs font-semibold text-white underline underline-offset-4 whitespace-nowrap"
              >
                Add vehicle
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {vehicles.map((v) => {
                const selected = effectiveVehicleId === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVehicleId(v.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer",
                      selected
                        ? "border-white bg-white/[0.06]"
                        : "border-white/10 hover:border-white/25"
                    )}
                  >
                    <Car className="h-4 w-4 text-white/60 shrink-0" />
                    <span className="flex-1 text-sm font-medium text-white">
                      {v.make} {v.model}
                      {v.color ? ` · ${v.color}` : ""}
                    </span>
                    {v.licensePlate && (
                      <span className="text-xs text-white/55 font-mono">{v.licensePlate}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <span className="mb-1.5 block text-sm font-medium text-white/80">Seats to share</span>
            <div className="flex gap-2">
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={seats === n}
                  onClick={() => setSeats(n)}
                  className={cn(
                    "flex h-11 flex-1 items-center justify-center rounded-xl border text-sm font-semibold transition-colors cursor-pointer tabular-nums",
                    seats === n
                      ? "border-white bg-white text-black"
                      : "border-white/10 bg-white/[0.04] text-white/70 hover:border-white/25"
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <Input
            label="Price per seat (INR)"
            type="number"
            min={10}
            max={500}
            hint="Between ₹10 and ₹500"
            value={pricePerSeat.toString()}
            onChange={(e) => setPricePerSeat(parseInt(e.target.value, 10) || 0)}
          />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
          <div>
            <p className="text-sm font-medium text-white">Women-only carpool</p>
            <p className="text-xs text-white/55">Only match with female riders</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={womenOnly}
            aria-label="Women-only carpool"
            onClick={() => setWomenOnly((v) => !v)}
            className={cn(
              "relative h-7 w-12 rounded-full transition-colors cursor-pointer shrink-0",
              womenOnly ? "bg-pink-500" : "bg-white/20"
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 h-6 w-6 rounded-full bg-white transition-transform",
                womenOnly ? "left-[22px]" : "left-0.5"
              )}
            />
          </button>
        </div>
      </section>

      {publishMutation.isError && (
        <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {publishError}
        </div>
      )}

      <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs text-white/65 tabular-nums">
          <p className="text-sm font-semibold text-white">
            {formatINR(pricePerSeat)} / seat · {seats} seat{seats > 1 ? "s" : ""}
          </p>
          <p className="mt-0.5">
            {selectedDays.length > 0 ? selectedDays.join(", ") : "Select days"} at {departureTime}
          </p>
        </div>
        <Button
          type="button"
          size="lg"
          loading={publishMutation.isPending}
          disabled={!canPublish}
          onClick={() => publishMutation.mutate()}
        >
          Publish Offer
        </Button>
      </div>
    </div>
  );
}
