"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";

function PublicLayoutInner({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = useAuthStore((s) => s.token);
  const hasHydrated = useAuthStore((s) => s._hasHydrated);

  const rawNext = searchParams.get("next");
  const safeNext =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/dashboard";

  useEffect(() => {
    if (hasHydrated && token) {
      router.replace(safeNext);
    }
  }, [hasHydrated, token, router, safeNext]);

  if (hasHydrated && token) return null;

  return (
    <div className="flex min-h-dvh items-center justify-center bg-black px-4 py-8">
      <div className="w-full max-w-md">
        <header className="mb-7 text-center">
          <p className="text-2xl font-bold tracking-tight text-white">Yaatra</p>
          <p className="mt-1.5 text-sm text-white/60">Carpools and on-demand rides</p>
        </header>
        {children}
      </div>
    </div>
  );
}

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-black" />}>
      <PublicLayoutInner>{children}</PublicLayoutInner>
    </Suspense>
  );
}
