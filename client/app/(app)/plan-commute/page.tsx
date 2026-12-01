"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Clock, Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { AddressAutocomplete } from "@/components/maps/address-autocomplete";
import { cn } from "@/lib/utils";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function PlanCommutePage() {
  const router = useRouter();
  const [homeAddress, setHomeAddress] = useState("");
  const [workAddress, setWorkAddress] = useState("");
  const [homeCoords, setHomeCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [workCoords, setWorkCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [scheduleType, setScheduleType] = useState<"single" | "recurring">("recurring");
  const [selectedDays, setSelectedDays] = useState<string[]>(["Mon", "Tue", "Wed", "Thu", "Fri"]);
  const [departureTime, setDepartureTime] = useState("09:00");

  const toggleDay = (day: string) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSearch = () => {
    if (!homeCoords || !workCoords) return;
    const params = new URLSearchParams({
      pickupAddress: homeAddress,
      pickupLat: String(homeCoords.lat),
      pickupLng: String(homeCoords.lng),
      dropAddress: workAddress,
      dropLat: String(workCoords.lat),
      dropLng: String(workCoords.lng),
      time: departureTime,
    });
    if (scheduleType === "single") {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      params.set("date", iso);
    }
    router.push(`/plan-commute/matches?${params.toString()}`);
  };

  const canSearch = Boolean(
    homeAddress &&
      workAddress &&
      homeCoords &&
      workCoords &&
      (scheduleType === "single" || selectedDays.length > 0)
  );

  return (
    <div className="animate-fade-in space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">Plan Commute</h1>
        <p className="mt-0.5 text-sm text-white/60">Match with drivers along your daily route</p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 space-y-4">
        <div>
          <span className="mb-1.5 block text-sm font-medium text-white/80">Home address</span>
          <AddressAutocomplete
            value={homeAddress}
            onChange={setHomeAddress}
            onPlaceSelect={(place) => {
              setHomeAddress(place.address);
              setHomeCoords({ lat: place.lat, lng: place.lng });
            }}
            placeholder="Search home address"
          />
        </div>
        <div>
          <span className="mb-1.5 block text-sm font-medium text-white/80">Work address</span>
          <AddressAutocomplete
            value={workAddress}
            onChange={setWorkAddress}
            onPlaceSelect={(place) => {
              setWorkAddress(place.address);
              setWorkCoords({ lat: place.lat, lng: place.lng });
            }}
            placeholder="Search work address"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 space-y-4">
        <div className="flex gap-2">
          <Chip active={scheduleType === "recurring"} onClick={() => setScheduleType("recurring")}>
            <Repeat className="h-3.5 w-3.5" /> Recurring
          </Chip>
          <Chip active={scheduleType === "single"} onClick={() => setScheduleType("single")}>
            <Calendar className="h-3.5 w-3.5" /> Tomorrow only
          </Chip>
        </div>

        {scheduleType === "recurring" && (
          <div>
            <span className="mb-2 block text-xs font-medium text-white/60">Commute days</span>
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
        )}

        <div>
          <label htmlFor="commute-departure-time" className="mb-1.5 block text-sm font-medium text-white/80">
            Departure time
          </label>
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 h-11">
            <Clock className="h-4 w-4 text-white/50 shrink-0" />
            <input
              id="commute-departure-time"
              type="time"
              value={departureTime}
              onChange={(e) => setDepartureTime(e.target.value)}
              className="flex-1 bg-transparent text-sm text-white focus:outline-none tabular-nums"
            />
          </div>
        </div>
      </div>

      <Button type="button" onClick={handleSearch} className="w-full" size="lg" disabled={!canSearch}>
        Find Carpools
      </Button>
    </div>
  );
}
