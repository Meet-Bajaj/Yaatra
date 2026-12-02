"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarCheck, Car, Shield, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";

interface ServiceItem {
  id: string;
  name: string;
  summary: string;
  headline: string;
  detail: string;
  specs: Array<{ label: string; value: string }>;
  ctaLabel: string;
  href: string;
  image: string;
  imageAlt: string;
  icon: typeof Car;
}

const SERVICES: ServiceItem[] = [
  {
    id: "carpool",
    name: "Daily Carpool",
    summary: "Share empty seats along busy office corridors",
    headline: "Match verified drivers already heading your way.",
    detail:
      "Cut daily travel expense by booking 1 to 3 open seats in a commuter vehicle traveling along your corridor at fixed departure times.",
    specs: [
      { label: "Seats", value: "1–3 co-passenger seats" },
      { label: "Pricing", value: "Fixed per-seat fare" },
      { label: "Booking", value: "Pre-match or same day" },
      { label: "Community", value: "Two-way ratings" },
    ],
    ctaLabel: "Explore Commute Matches",
    href: "/plan-commute",
    image: "/images/commute-carpool.jpg",
    imageAlt: "Office commuters boarding a shared hatchback outside a tech park",
    icon: Users,
  },
  {
    id: "on-demand",
    name: "On-Demand Rides",
    summary: "Direct point-to-point pickup in minutes",
    headline: "Direct city pickups with transparent upfront estimates.",
    detail:
      "Search your destination and compare nearby drivers before booking. View driver ratings, vehicle make, and exact fare breakdown across Wallet, UPI, or Cash.",
    specs: [
      { label: "Booking", value: "Instant dispatch" },
      { label: "Tracking", value: "Live route updates" },
      { label: "Payments", value: "Wallet · UPI · Cash" },
      { label: "Verification", value: "KYC-checked drivers" },
    ],
    ctaLabel: "Book a Ride Now",
    href: "/ride-now",
    image: "/images/hero-ride.jpg",
    imageAlt: "Dark urban sedan ready for immediate city pickup",
    icon: Car,
  },
  {
    id: "women-only",
    name: "Women-Only Pool",
    summary: "Filter and publish women-exclusive shared trips",
    headline: "Dedicated carpool matching for women commuters.",
    detail:
      "Drivers can mark seat offers as Women-Only, and riders can filter both instant search and commute matches down to women-exclusive rides with one tap.",
    specs: [
      { label: "Visibility", value: "Women-only filter" },
      { label: "Safety", value: "SOS + trip link share" },
      { label: "Trust", value: "Aadhaar & DL KYC" },
      { label: "Support", value: "Emergency contact alerts" },
    ],
    ctaLabel: "Open Safety & Preferences",
    href: "/safety",
    image: "/images/commute-carpool.jpg",
    imageAlt: "Safe afternoon commuter pickup at a glass corporate campus",
    icon: Shield,
  },
  {
    id: "schedules",
    name: "Recurring Schedules",
    summary: "Mon–Fri office routines automated in one list",
    headline: "Set your weekday commute once and manage every leg.",
    detail:
      "Drivers publish recurring days and departure slots once; riders book into matching recurring runs and cancel individual dates cleanly whenever plans change.",
    specs: [
      { label: "Cadence", value: "Mon–Sun recurring slots" },
      { label: "Flexibility", value: "Cancel single instances" },
      { label: "Management", value: "Unified Schedules view" },
      { label: "Host control", value: "Pause or resume anytime" },
    ],
    ctaLabel: "View My Schedules",
    href: "/schedules",
    image: "/images/driver-cockpit.jpg",
    imageAlt: "Driver perspective heading smoothly along a regular urban expressway",
    icon: CalendarCheck,
  },
];

export function ServicesShowcase() {
  const [activeId, setActiveId] = useState<string>(SERVICES[0].id);
  const token = useAuthStore((s) => s.token);
  const active = SERVICES.find((s) => s.id === activeId) ?? SERVICES[0];

  const resolvedHref = (path: string) =>
    token ? path : `/login?next=${encodeURIComponent(path)}`;

  return (
    <section id="services" className="mx-auto max-w-6xl px-6 lg:px-8 py-20 lg:py-24 border-t border-white/[0.08]">
      <div className="mb-12 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <h2 className="max-w-xl text-3xl font-semibold tracking-[-0.03em] text-white lg:text-4xl">
          Four ways to move across the city, unified in one account.
        </h2>
        <p className="max-w-sm text-sm leading-relaxed text-white/60">
          Switch seamlessly between instant point-to-point cabs and shared daily commutes without juggling separate apps.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5 flex flex-col justify-between gap-2" role="tablist" aria-label="Yaatra ride services">
          {SERVICES.map((item) => {
            const Icon = item.icon;
            const isSelected = item.id === active.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveId(item.id)}
                className={cn(
                  "group flex items-start gap-4 rounded-2xl border p-5 text-left transition-all cursor-pointer",
                  isSelected
                    ? "border-white/25 bg-[#0e0e11]"
                    : "border-white/[0.07] bg-transparent hover:border-white/15 hover:bg-white/[0.02]"
                )}
              >
                <div
                  className={cn(
                    "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors",
                    isSelected
                      ? "border-white bg-white text-black"
                      : "border-white/10 bg-white/[0.04] text-white/70 group-hover:text-white"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-base font-semibold text-white">{item.name}</p>
                  <p className="mt-1 text-sm text-white/60 leading-snug">{item.summary}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          className="lg:col-span-7 flex flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#0a0a0c]"
        >
          <div className="relative h-64 w-full overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={active.image}
              alt={active.imageAlt}
              className="h-full w-full object-cover object-center transition-all duration-300"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0a0a0c] via-[#0a0a0c]/30 to-transparent"
            />
          </div>

          <div className="flex flex-1 flex-col justify-between p-8 pt-2">
            <div>
              <h3 className="text-2xl font-semibold tracking-tight text-white">
                {active.headline}
              </h3>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/65">
                {active.detail}
              </p>

              <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-white/[0.08] pt-6">
                {active.specs.map((spec) => (
                  <div key={spec.label}>
                    <dt className="text-xs text-white/45">{spec.label}</dt>
                    <dd className="mt-0.5 text-sm font-medium text-white">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-white/[0.08] pt-5">
              <Link
                href={resolvedHref(active.href)}
                className="inline-flex items-center gap-2 text-sm font-semibold text-white hover:underline underline-offset-4"
              >
                {active.ctaLabel}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <span className="text-xs text-white/45">Available on desktop &amp; mobile</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
