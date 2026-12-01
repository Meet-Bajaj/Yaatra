import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-black px-4 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-white/50">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-white">Page not found</h1>
      <p className="mt-1.5 mb-6 max-w-sm text-sm text-white/60">
        The page you requested does not exist or has moved.
      </p>
      <Link
        href="/dashboard"
        className="inline-flex h-11 items-center justify-center rounded-xl bg-white px-5 text-sm font-medium text-black hover:bg-white/90 transition-colors"
      >
        Go to Dashboard
      </Link>
    </div>
  );
}
