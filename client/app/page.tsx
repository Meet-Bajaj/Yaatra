"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { DesktopLanding } from "@/components/landing/desktop-landing";
import { useAuthStore } from "@/stores/authStore";

/**
 * Responsive root entry:
 * - Mobile (< 768px): keeps the exact existing flow by redirecting immediately to /login or /dashboard.
 * - Desktop (>= 768px): renders the dedicated desktop landing experience.
 */
export default function HomePage() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const hasHydrated = useAuthStore((s) => s._hasHydrated);

  useEffect(() => {
    if (!hasHydrated) return;

    const mq = window.matchMedia("(max-width: 767px)");
    const syncMobileRoute = (matches: boolean) => {
      if (matches) {
        router.replace(token ? "/dashboard" : "/login");
      }
    };

    syncMobileRoute(mq.matches);

    const onChange = (event: MediaQueryListEvent) => syncMobileRoute(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [hasHydrated, token, router]);

  return (
    <>
      {/* Mobile viewport keeps zero desktop landing footprint while transitioning straight to /login or /dashboard */}
      <div className="flex min-h-dvh items-center justify-center bg-black md:hidden">
        <span className="text-lg font-bold tracking-tight text-white">Yaatra</span>
      </div>

      {/* Dedicated Desktop Experience */}
      <div className="hidden md:block">
        <DesktopLanding />
      </div>
    </>
  );
}
