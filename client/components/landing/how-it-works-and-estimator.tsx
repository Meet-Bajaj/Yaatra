"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Car, UserCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";
import { Button } from "@/components/ui/button";

const RIDER_STEPS = [
  {
    step: "01",
    title: "Enter pickup & destination",
    body: "Choose an instant Ride Now trip or a recurring Plan Commute window along your daily route.",
  },
  {
    step: "02",
    title: "Compare verified options",
    body: "Review upfront cab estimates or fixed per-seat carpool fares, driver ratings, and vehicle details.",
  },
  {
    step: "03",
    title: "Track & settle cleanly",
    body: "Follow your pickup live, share your trip link with emergency contacts, and pay via Wallet, UPI, or Cash.",
  },
];

const DRIVER_STEPS = [
  {
    step: "01",
    title: "Verify vehicle & documents",
    body: "Upload your Driving License, Aadhaar, and car plate details in minutes for quick KYC clearance.",
  },
  {
    step: "02",
    title: "Go online or offer commute seats",
    body: "Toggle online to accept nearby on-demand trips or publish recurring seats along your regular drive.",
  },
  {
    step: "03",
    title: "Track earnings & withdraw",
    body: "Monitor completed trip settlements in real time and withdraw wallet earnings directly from ₹1,100.",
  },
];

export function HowItWorksAndEstimator() {
  const [perspective, setPerspective] = useState<"rider" | "driver">("rider");
  const [distanceKm, setDistanceKm] = useState<number>(12);
  const [seats, setSeats] = useState<number>(2);
  const token = useAuthStore((s) => s.token);

  const steps = perspective === "rider" ? RIDER_STEPS : DRIVER_STEPS;

  // Illustrative fare benchmark aligned with Yaatra city rate assumptions
  const dedicatedFare = Math.round(45 + distanceKm * 16);
  const carpoolSeatFare = Math.round(25 + distanceKm * 7.5);
  const driverMonthlyOffset = Math.round(carpoolSeatFare * seats * 2 * 22);

  return (
    <section id="how-it-works" className="mx-auto max-w-6xl px-6 lg:px-8 py-20 lg:py-24 border-t border-white/[0.08]">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h2 className="text-3xl font-semibold tracking-[-0.03em] text-white lg:text-4xl">
            From search to drop-off in three clear steps.
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/60">
            No multi-screen onboarding mazes. Switch views to see how Yaatra works for daily riders and seat hosts.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Workflow perspective"
          className="inline-flex rounded-xl border border-white/10 bg-[#0a0a0c] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={perspective === "rider"}
            onClick={() => setPerspective("rider")}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-colors cursor-pointer",
              perspective === "rider" ? "bg-white text-black" : "text-white/65 hover:text-white"
            )}
          >
            <Car className="h-3.5 w-3.5" />
            For Riders
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={perspective === "driver"}
            onClick={() => setPerspective("driver")}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-colors cursor-pointer",
              perspective === "driver" ? "bg-white text-black" : "text-white/65 hover:text-white"
            )}
          >
            <UserCheck className="h-3.5 w-3.5" />
            For Drivers
          </button>
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {steps.map((item) => (
          <div key={item.step} className="border-t border-white/15 pt-6">
            <span className="font-mono text-xs font-medium text-white/45">{item.step}</span>
            <h3 className="mt-3 text-lg font-semibold text-white">{item.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/60">{item.body}</p>
          </div>
        ))}
      </div>

      {/* Interactive Route Economics Estimator */}
      <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-8 rounded-3xl border border-white/10 bg-[#0a0a0c] p-8 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div>
            <h3 className="text-2xl font-semibold tracking-tight text-white">
              Compare direct fare vs. shared carpool seats
            </h3>
            <p className="mt-1.5 text-sm text-white/60">
              Adjust your typical one-way commute distance and open seats to preview indicative trip economics.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-white/75">One-way distance</span>
                <span className="font-mono font-semibold text-white tabular-nums">{distanceKm} km</span>
              </div>
              <input
                type="range"
                min={4}
                max={35}
                step={1}
                value={distanceKm}
                onChange={(e) => setDistanceKm(Number(e.target.value))}
                aria-label="One-way commute distance in kilometers"
                className="w-full accent-white cursor-pointer"
              />
              <div className="mt-1 flex justify-between text-[11px] text-white/40 tabular-nums">
                <span>4 km</span>
                <span>20 km</span>
                <span>35 km</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-medium text-white/75">Carpool seats shared</span>
              <div className="flex items-center gap-2">
                {[1, 2, 3].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setSeats(n)}
                    className={cn(
                      "h-9 w-11 rounded-xl border text-xs font-semibold tabular-nums transition-colors cursor-pointer",
                      seats === n
                        ? "border-white bg-white text-black"
                        : "border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25 hover:text-white"
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-black p-6 space-y-4">
          <div className="flex items-baseline justify-between border-b border-white/[0.08] pb-3.5">
            <span className="text-xs text-white/60">Carpool per seat</span>
            <span className="text-2xl font-bold text-white tabular-nums">₹{carpoolSeatFare}</span>
          </div>
          <div className="flex items-baseline justify-between border-b border-white/[0.08] pb-3.5">
            <span className="text-xs text-white/60">Direct on-demand cab</span>
            <span className="text-lg font-medium text-white/80 tabular-nums">₹{dedicatedFare}</span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-white/60">
              Driver offset ({seats} {seats === 1 ? "seat" : "seats"}, 22 workdays)
            </span>
            <span className="text-lg font-semibold text-emerald-400 tabular-nums">
              ₹{driverMonthlyOffset.toLocaleString("en-IN")}/mo
            </span>
          </div>

          <div className="pt-2">
            <Link
              href={token ? "/ride-now" : `/login?next=${encodeURIComponent("/ride-now")}`}
              className="block"
            >
              <Button variant="outline" className="w-full">
                Check live route fare
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
