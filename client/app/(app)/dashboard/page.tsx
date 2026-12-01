"use client";

import Link from "next/link";
import {
  Car,
  Calendar,
  ArrowRight,
  Clock,
  MapPin,
  Wallet,
  Bell,
  ShieldCheck,
  Wifi,
  WifiOff,
  TrendingUp,
  Users,
  Check,
  X,
} from "lucide-react";
import { useAuthStore } from "@/stores/authStore";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { cn, formatINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface UpcomingRide {
  id: string;
  pickupAddress?: string;
  dropoffAddress?: string;
  dropAddress?: string;
  status: string;
  scheduledFor?: string;
  createdAt?: string;
  fare?: number;
}

export default function DashboardPage() {
  const { user, updateUser } = useAuthStore();
  const queryClient = useQueryClient();

  useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      try {
        const res = await api.get(API.users.me);
        if (res.data) {
          updateUser(res.data);
        }
        return res.data;
      } catch {
        return null;
      }
    },
  });

  const isDriver = user?.role === "DRIVER" || user?.role === "BOTH";
  const isRider = user?.role === "RIDER" || user?.role === "BOTH";
  const isAdmin = user?.role === "ADMIN";

  const { data: driverProfile } = useQuery({
    queryKey: ["driver-profile"],
    queryFn: async () => {
      try {
        const res = await api.get(API.driver.profile);
        return res.data as { isOnline?: boolean };
      } catch {
        return null;
      }
    },
    enabled: isDriver,
  });

  const { data: earnings } = useQuery({
    queryKey: ["driver-earnings"],
    queryFn: async () => {
      try {
        const res = await api.get(API.driver.earnings);
        return res.data as {
          totalEarnings: number;
          todayEarnings: number;
          todayTrips: number;
        };
      } catch {
        return null;
      }
    },
    enabled: isDriver,
  });

  const { data: requests = [] } = useQuery({
    queryKey: ["driver-requests"],
    queryFn: async () => {
      try {
        const res = await api.get(API.driver.requests);
        const raw = Array.isArray(res.data) ? res.data : [];
        return raw.map(
          (r: {
            id: string;
            pickupAddress?: string;
            dropAddress?: string;
            pickupTime?: string;
            rider?: { name?: string };
          }) => ({
            id: r.id,
            riderName: r.rider?.name || "Rider",
            route: `${r.pickupAddress || "Pickup"} → ${r.dropAddress || "Dropoff"}`,
            time: r.pickupTime ? new Date(r.pickupTime).toLocaleString() : "Now",
          })
        ) as Array<{ id: string; riderName: string; route: string; time: string }>;
      } catch {
        return [];
      }
    },
    enabled: isDriver,
    refetchInterval: 10000,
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
    enabled: isDriver,
  });

  const { data: upcomingRides = [] } = useQuery({
    queryKey: ["rides-upcoming"],
    queryFn: async () => {
      try {
        const res = await api.get(API.rides.upcoming);
        return (Array.isArray(res.data) ? res.data : []) as UpcomingRide[];
      } catch {
        return [];
      }
    },
    enabled: !isAdmin,
  });

  const toggleOnlineMutation = useMutation({
    mutationFn: async (goOnline: boolean) => {
      if (!goOnline) {
        return api.post(API.driver.goOffline);
      }

      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error("Location services are unavailable in this browser."));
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
      const grid = Math.floor(lat * 10) + "" + Math.floor(lng * 10);
      const zone = `zone-${grid}`;
      const vehicleId = vehicles[0]?.id;

      return api.post(API.driver.goOnline, { lat, lng, zone, vehicleId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-profile"] });
      queryClient.invalidateQueries({ queryKey: ["driver-earnings"] });
    },
  });

  const acceptMutation = useMutation({
    mutationFn: (tripId: string) => api.post(API.driver.accept, { tripId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["driver-requests"] }),
  });

  const rejectMutation = useMutation({
    mutationFn: (tripId: string) => api.post(API.driver.reject, { tripId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["driver-requests"] }),
  });

  const isOnline = driverProfile?.isOnline ?? false;
  const pendingRequests = requests.slice(0, 3);
  const nextRide = upcomingRides[0];

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Hello, {user?.name?.split(" ")[0] || "there"}
          </h1>
          <p className="mt-0.5 text-sm text-white/60">
            {isAdmin
              ? "Platform operations and review queue"
              : isDriver && isRider
                ? "Switch between riding and driving anytime"
                : isDriver
                  ? "Manage availability, offers, and earnings"
                  : "Book an on-demand ride or join a daily carpool"}
          </p>
        </div>
        <Link
          href="/profile"
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/75 hover:bg-white/[0.08] hover:text-white transition-colors"
        >
          <MapPin className="h-3.5 w-3.5 text-white/55" />
          {user?.city || "Set city"}
        </Link>
      </div>

      {/* Admin Actions */}
      {isAdmin && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            href="/admin"
            className="group rounded-2xl border border-white/10 bg-[#0a0a0c] p-5 transition-colors hover:border-white/25 hover:bg-white/[0.04]"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-black">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-white">Admin Overview</h2>
            <p className="mt-1 mb-4 text-sm text-white/60">Revenue, active users, and trip volume</p>
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-white/80 group-hover:text-white">
              Open overview <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>

          <Link
            href="/admin/users"
            className="group rounded-2xl border border-white/10 bg-[#0a0a0c] p-5 transition-colors hover:border-white/25 hover:bg-white/[0.04]"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white">
              <Users className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-white">Users</h2>
            <p className="mt-1 mb-4 text-sm text-white/60">Search accounts and manage statuses</p>
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-white/80 group-hover:text-white">
              Manage users <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        </div>
      )}

      {/* Driver Status + Earnings */}
      {isDriver && (
        <section className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-xl",
                  isOnline ? "bg-emerald-500/15 text-emerald-400" : "bg-white/[0.06] text-white/55"
                )}
              >
                {isOnline ? <Wifi className="h-5 w-5" /> : <WifiOff className="h-5 w-5" />}
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  {isOnline ? "Online for rides" : "Currently offline"}
                </p>
                <p className="text-xs text-white/60">
                  {isOnline
                    ? "Receiving on-demand ride requests nearby"
                    : "Share your location to go online"}
                </p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant={isOnline ? "destructive" : "default"}
              loading={toggleOnlineMutation.isPending}
              onClick={() => toggleOnlineMutation.mutate(!isOnline)}
            >
              {isOnline ? "Go offline" : "Go online"}
            </Button>
          </div>

          {toggleOnlineMutation.isError && (
            <p role="alert" className="mt-3 text-xs text-red-400">
              Location access is required to go online. Enable browser location and try again.
            </p>
          )}

          <div className="mt-4 grid grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-white/55">Rides today</p>
              <p className="mt-0.5 text-lg font-semibold text-white tabular-nums">
                {earnings?.todayTrips ?? 0}
              </p>
            </div>
            <div>
              <p className="text-xs text-white/55">Earned today</p>
              <p className="mt-0.5 text-lg font-semibold text-white tabular-nums">
                {formatINR(earnings?.todayEarnings ?? 0)}
              </p>
            </div>
            <div>
              <p className="text-xs text-white/55">Total earnings</p>
              <p className="mt-0.5 text-lg font-semibold text-white tabular-nums">
                {formatINR(earnings?.totalEarnings ?? 0)}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Driver Incoming Requests */}
      {isDriver && pendingRequests.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Incoming requests</h2>
            <Link href="/driver/requests" className="text-xs font-medium text-white/65 hover:text-white">
              View all ({requests.length})
            </Link>
          </div>
          <div className="space-y-2">
            {pendingRequests.map((req) => (
              <div
                key={req.id}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0c] p-3.5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-sm font-semibold text-white shrink-0">
                  {req.riderName?.[0] || "R"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{req.riderName}</p>
                  <p className="text-xs text-white/60 truncate">{req.route}</p>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label={`Decline ride from ${req.riderName}`}
                    onClick={() => rejectMutation.mutate(req.id)}
                    disabled={rejectMutation.isPending || acceptMutation.isPending}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-red-300 hover:bg-red-500/15 transition-colors touch-target"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Accept ride from ${req.riderName}`}
                    onClick={() => acceptMutation.mutate(req.id)}
                    disabled={acceptMutation.isPending || rejectMutation.isPending}
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-black hover:bg-white/90 transition-colors touch-target"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Rider Quick Actions */}
      {isRider && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            href="/ride-now"
            className="group rounded-2xl border border-white/15 bg-[#0e0e11] p-5 transition-colors hover:border-white/30 hover:bg-[#141418]"
          >
            <div className="mb-3.5 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-black">
              <Car className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-white">Ride Now</h2>
            <p className="mt-1 mb-4 text-sm text-white/60">
              Book an on-demand ride to your destination
            </p>
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-white">
              Search rides <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>

          <Link
            href="/plan-commute"
            className="group rounded-2xl border border-white/10 bg-[#0a0a0c] p-5 transition-colors hover:border-white/25 hover:bg-[#111114]"
          >
            <div className="mb-3.5 flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white">
              <Calendar className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-white">Plan Commute</h2>
            <p className="mt-1 mb-4 text-sm text-white/60">
              Match with recurring daily carpool routes
            </p>
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-white/80 group-hover:text-white">
              Find a carpool <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        </div>
      )}

      {/* Next Upcoming Ride */}
      {!isAdmin && (
        <section className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4">
          {nextRide ? (
            <Link
              href={
                ["SEARCHING", "DRIVER_ASSIGNED", "ARRIVING", "IN_PROGRESS"].includes(nextRide.status)
                  ? "/active-trip"
                  : `/rides/${nextRide.id}`
              }
              className="flex items-center gap-3.5 group"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white shrink-0">
                <Clock className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-white truncate">
                    {nextRide.pickupAddress || "Pickup"} → {nextRide.dropoffAddress || nextRide.dropAddress || "Dropoff"}
                  </p>
                </div>
                <p className="text-xs text-white/60 mt-0.5">
                  {nextRide.status.replace("_", " ")}
                  {nextRide.scheduledFor ? ` · ${new Date(nextRide.scheduledFor).toLocaleString()}` : ""}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-white/50 group-hover:text-white transition-colors shrink-0" />
            </Link>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.06] text-white/55 shrink-0">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">No upcoming rides</p>
                  <p className="text-xs text-white/60">
                    {isDriver && !isRider
                      ? "Offer a seat or go online to accept trips"
                      : "Your confirmed rides will appear here"}
                  </p>
                </div>
              </div>
              <Link
                href={isDriver && !isRider ? "/driver/offer-seat" : "/rides"}
                className="text-xs font-medium text-white/75 hover:text-white whitespace-nowrap"
              >
                {isDriver && !isRider ? "Offer a seat" : "View rides"}
              </Link>
            </div>
          )}
        </section>
      )}

      {/* Shortcuts */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {isAdmin ? (
          <>
            <QuickTile href="/admin/verification" icon={ShieldCheck} label="Verification" />
            <QuickTile href="/admin/disputes" icon={Bell} label="Disputes" />
            <QuickTile href="/wallet" icon={Wallet} label="Wallet" />
            <QuickTile href="/notifications" icon={Bell} label="Notifications" />
          </>
        ) : (
          <>
            <QuickTile href="/wallet" icon={Wallet} label="Wallet" />
            <QuickTile href="/notifications" icon={Bell} label="Notifications" />
            <QuickTile href="/safety" icon={ShieldCheck} label="Safety" />
            <QuickTile
              href={isDriver ? "/driver/earnings" : "/schedules"}
              icon={isDriver ? TrendingUp : Calendar}
              label={isDriver ? "Earnings" : "Schedules"}
            />
          </>
        )}
      </div>
    </div>
  );
}

function QuickTile({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: typeof Wallet;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0c] px-4 py-3.5 text-sm font-medium text-white/80 transition-colors hover:border-white/20 hover:bg-white/[0.04] hover:text-white touch-target"
    >
      <Icon className="h-4 w-4 text-white/55 shrink-0" />
      <span>{label}</span>
    </Link>
  );
}
