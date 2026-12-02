"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Navigation,
  PhoneCall,
  Share2,
  ShieldCheck,
  Smartphone,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/authStore";
import { QuickBookConsole, type SelectedPoint } from "./quick-book-console";
import { RouteVisualizer } from "./route-visualizer";
import { ServicesShowcase } from "./services-showcase";
import { HowItWorksAndEstimator } from "./how-it-works-and-estimator";

const SAFETY_GUARDS = [
  {
    title: "Government KYC verification",
    detail:
      "Drivers upload Aadhaar, PAN, and Driving License documents reviewed by the verification team before hosting trips.",
    icon: ShieldCheck,
  },
  {
    title: "Women-only carpool option",
    detail:
      "Publish women-exclusive seat offers or restrict both instant search and commute matches with a single toggle.",
    icon: Check,
  },
  {
    title: "Emergency SOS & trip sharing",
    detail:
      "Save trusted emergency contacts, generate live tracking links for active trips, and send SOS alerts immediately.",
    icon: Share2,
  },
  {
    title: "Transparent wallet & UPI rails",
    detail:
      "Inspect exact base, distance, and platform fees before confirming, then pay with Wallet, UPI, or Cash.",
    icon: Wallet,
  },
];

export function DesktopLanding() {
  const { token, user, _hasHydrated } = useAuthStore();
  const isSignedIn = _hasHydrated && Boolean(token);

  const [previewPickup, setPreviewPickup] = useState<SelectedPoint | null>(null);
  const [previewDropoff, setPreviewDropoff] = useState<SelectedPoint | null>(null);

  const authLink = (target: string) =>
    isSignedIn ? target : `/login?next=${encodeURIComponent(target)}`;

  return (
    <div className="min-h-screen bg-black text-white selection:bg-white/25 selection:text-white">
      {/* Desktop Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-black/90 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-8">
          <Link href="/" className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/Yaatra.png"
              alt="Yaatra monogram"
              className="h-9 w-9 rounded-xl border border-white/10 object-cover"
            />
            <span className="text-lg font-bold tracking-tight text-white">Yaatra</span>
          </Link>

          <nav aria-label="Landing sections" className="hidden lg:flex items-center gap-8">
            <a
              href="#services"
              className="text-sm font-medium text-white/65 hover:text-white transition-colors"
            >
              Services
            </a>
            <a
              href="#how-it-works"
              className="text-sm font-medium text-white/65 hover:text-white transition-colors"
            >
              How it works
            </a>
            <a
              href="#drivers"
              className="text-sm font-medium text-white/65 hover:text-white transition-colors"
            >
              Drive &amp; Host
            </a>
            <a
              href="#safety"
              className="text-sm font-medium text-white/65 hover:text-white transition-colors"
            >
              Safety
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {isSignedIn ? (
              <>
                <Link
                  href="/dashboard"
                  className="text-sm font-medium text-white/75 hover:text-white px-3 py-2 transition-colors"
                >
                  {user?.name ? `${user.name.split(" ")[0]} · Dashboard` : "Open Dashboard"}
                </Link>
                <Link href="/ride-now">
                  <Button size="sm">
                    Book a Ride
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm font-medium text-white/75 hover:text-white px-3 py-2 transition-colors"
                >
                  Sign in
                </Link>
                <Link href="/register">
                  <Button size="sm">
                    Book a Ride
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* First Viewport — Interactive Booking Hero */}
        <section className="mx-auto max-w-6xl px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-7">
              <div className="space-y-4">
                <h1 className="text-[clamp(2.65rem,4.1vw,4rem)] font-semibold leading-[1.05] tracking-[-0.04em] text-white text-balance">
                  Shared commutes and instant rides, built for city rhythm.
                </h1>
                <p className="max-w-lg text-base leading-relaxed text-white/65">
                  Book a direct pickup in seconds or match daily office carpools with KYC-verified drivers already traveling your corridor.
                </p>
              </div>

              <QuickBookConsole
                onRouteChange={(p, d) => {
                  setPreviewPickup(p);
                  setPreviewDropoff(d);
                }}
              />

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/55">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  Aadhaar &amp; DL verified drivers
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Wallet className="h-3.5 w-3.5 text-white/70" />
                  Wallet, UPI &amp; Cash supported
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Navigation className="h-3.5 w-3.5 text-blue-400" />
                  Live tracking &amp; trip sharing
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <RouteVisualizer pickup={previewPickup} dropoff={previewDropoff} />
            </div>
          </div>
        </section>

        {/* Interactive Service Architecture */}
        <ServicesShowcase />

        {/* How It Works & Live Economics Estimator */}
        <HowItWorksAndEstimator />

        {/* Driver & Host Value Proposition */}
        <section id="drivers" className="mx-auto max-w-6xl px-6 lg:px-8 py-20 lg:py-24 border-t border-white/[0.08]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0a0a0c]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/driver-cockpit.jpg"
                  alt="Driver perspective inside a minimalist vehicle cockpit heading along a city flyover at dusk"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent"
                />
                <div className="absolute inset-x-5 bottom-5 flex items-center justify-between rounded-2xl border border-white/12 bg-black/85 px-4 py-3 backdrop-blur-md">
                  <div>
                    <p className="text-xs text-white/55">Dual host options</p>
                    <p className="text-sm font-semibold text-white">
                      Scheduled carpool · On-demand trips
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Direct payout
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-6">
              <h2 className="text-3xl font-semibold tracking-[-0.03em] text-white lg:text-4xl">
                Turn empty daily seats into steady commute earnings.
              </h2>
              <p className="text-base leading-relaxed text-white/65">
                Whether you drive across town every weekday morning or take on-demand zone requests, Yaatra gives hosts a single cockpit to manage vehicles, seat pricing, and payouts.
              </p>

              <ul className="space-y-4 border-t border-white/[0.08] pt-6">
                <li className="flex items-start gap-3.5">
                  <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-black">
                    <Check className="h-3 w-3" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">One-screen commute publishing</p>
                    <p className="text-sm text-white/60">
                      Set pickup corridor, departure time, 1–3 open seats, per-seat fare, and optional Women-Only visibility.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-black">
                    <Check className="h-3 w-3" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">Pause, resume, or drive live anytime</p>
                    <p className="text-sm text-white/60">
                      Switch between recurring seat offers and instant Go Online dispatch from one driver account.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-black">
                    <Check className="h-3 w-3" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">Transparent ledger &amp; withdrawals</p>
                    <p className="text-sm text-white/60">
                      Track completed trips and withdraw wallet funds directly once balance reaches ₹1,100.
                    </p>
                  </div>
                </li>
              </ul>

              <div className="flex items-center gap-4 pt-2">
                <Link href={authLink("/driver/offer-seat")}>
                  <Button size="lg">
                    Offer a Seat
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href={isSignedIn ? "/driver/online" : "/register"}>
                  <Button variant="outline" size="lg">
                    {isSignedIn ? "Driver Console" : "Register as Driver"}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Safety Architecture & Mobile Companion Continuity */}
        <section id="safety" className="mx-auto max-w-6xl px-6 lg:px-8 py-20 lg:py-24 border-t border-white/[0.08]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-7 space-y-8">
              <div>
                <h2 className="text-3xl font-semibold tracking-[-0.03em] text-white lg:text-4xl">
                  Built around verifiable trust on every trip.
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/60">
                  Safety tools are part of the core booking lifecycle—visible before pickup, during the trip, and at settlement.
                </p>
              </div>

              <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
                {SAFETY_GUARDS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="flex items-start gap-4 py-5">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#0a0a0c] text-white/85">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-white">{item.title}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-white/60">{item.detail}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Mobile Booking Continuity Preview */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-white/12 bg-[#0a0a0c] p-7">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                  <div className="flex items-center gap-2.5">
                    <Smartphone className="h-4 w-4 text-white/80" />
                    <span className="text-sm font-semibold text-white">Pocket booking experience</span>
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] text-white/65">
                    &lt; 768px · Native Web
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-white/65">
                  Opening Yaatra on a phone skips the desktop showcase completely—putting quick Ride Now search, saved Home/Work shortcuts, and live trip status directly under your thumb.
                </p>

                {/* Stylized compact mobile screen preview */}
                <div className="mt-6 mx-auto max-w-[270px] rounded-[28px] border border-white/15 bg-black p-4 shadow-2xl">
                  <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
                    <span className="text-sm font-bold text-white">Yaatra</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Live
                    </span>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    <div className="rounded-xl border border-white/10 bg-[#0d0d10] p-3">
                      <p className="text-[11px] text-white/50">Pickup · Now</p>
                      <p className="mt-0.5 text-xs font-medium text-white truncate">
                        Indiranagar Metro → Bellandur
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-xl border border-white/15 bg-white text-black p-2.5">
                        <p className="text-[11px] font-semibold">Ride Now</p>
                        <p className="text-[10px] text-black/70">Instant cab</p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#0d0d10] p-2.5">
                        <p className="text-[11px] font-semibold text-white">Commute</p>
                        <p className="text-[10px] text-white/55">Daily pool</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0d0d10] px-3 py-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-white/75">
                        <PhoneCall className="h-3 w-3 text-emerald-400" />
                        Driver verified
                      </span>
                      <span className="font-mono text-xs font-semibold text-white">₹115</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-white/[0.08] pt-4">
                  <Link
                    href={authLink("/ride-now")}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:underline underline-offset-4"
                  >
                    Open booking flow
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/safety"
                    className="text-xs text-white/55 hover:text-white transition-colors"
                  >
                    Safety Center
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Closing Call to Action */}
        <section className="mx-auto max-w-6xl px-6 lg:px-8 py-20 lg:py-24 border-t border-white/[0.08]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 rounded-3xl border border-white/12 bg-[#0a0a0c] p-8 lg:p-12">
            <div className="max-w-xl">
              <h2 className="text-3xl font-semibold tracking-[-0.03em] text-white lg:text-4xl">
                Ready for a calmer daily commute?
              </h2>
              <p className="mt-3 text-base text-white/60">
                Sign in with OTP or password in seconds, or enter your route above to preview live rides right away.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Link href={authLink("/ride-now")}>
                <Button size="lg">
                  Book a Ride
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href={isSignedIn ? "/driver/offer-seat" : "/register"}>
                <Button variant="outline" size="lg">
                  {isSignedIn ? "Offer a Seat" : "Create Account"}
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Desktop Footer */}
      <footer className="border-t border-white/[0.08] bg-[#050506]">
        <div className="mx-auto max-w-6xl px-8 py-14">
          <div className="grid grid-cols-12 gap-8">
            <div className="col-span-5 space-y-3">
              <div className="flex items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/Yaatra.png"
                  alt="Yaatra logo"
                  className="h-8 w-8 rounded-lg border border-white/10 object-cover"
                />
                <span className="text-base font-bold text-white">Yaatra</span>
              </div>
              <p className="max-w-xs text-sm leading-relaxed text-white/55">
                On-demand rides and daily shared commutes with verified drivers, upfront pricing, and safety built into every trip.
              </p>
            </div>

            <div className="col-span-2 space-y-2.5 text-sm">
              <p className="font-semibold text-white">Ride</p>
              <ul className="space-y-2 text-white/60">
                <li>
                  <Link href={authLink("/ride-now")} className="hover:text-white transition-colors">
                    Ride Now
                  </Link>
                </li>
                <li>
                  <Link href={authLink("/plan-commute")} className="hover:text-white transition-colors">
                    Plan Commute
                  </Link>
                </li>
                <li>
                  <Link href={authLink("/schedules")} className="hover:text-white transition-colors">
                    Schedules
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-3 space-y-2.5 text-sm">
              <p className="font-semibold text-white">Drive &amp; Host</p>
              <ul className="space-y-2 text-white/60">
                <li>
                  <Link href={authLink("/driver/offer-seat")} className="hover:text-white transition-colors">
                    Offer a Seat
                  </Link>
                </li>
                <li>
                  <Link href={authLink("/driver/online")} className="hover:text-white transition-colors">
                    Go Online
                  </Link>
                </li>
                <li>
                  <Link href={authLink("/driver/earnings")} className="hover:text-white transition-colors">
                    Earnings &amp; Payouts
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-2 space-y-2.5 text-sm">
              <p className="font-semibold text-white">Account</p>
              <ul className="space-y-2 text-white/60">
                <li>
                  <Link href="/login" className="hover:text-white transition-colors">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-white transition-colors">
                    Create Account
                  </Link>
                </li>
                <li>
                  <Link href={authLink("/safety")} className="hover:text-white transition-colors">
                    Safety Center
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex items-center justify-between border-t border-white/[0.08] pt-6 text-xs text-white/45">
            <p>© {new Date().getFullYear()} Yaatra Mobility. Built for web &amp; mobile.</p>
            <p>Wallet · UPI · Cash · Verified KYC</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
