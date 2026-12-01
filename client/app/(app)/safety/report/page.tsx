"use client";

import { Suspense, useState } from "react";
import { ArrowLeft, Send } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function ReportForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [rideId, setRideId] = useState(searchParams.get("tripId") ?? "");

  const submitMutation = useMutation({
    mutationFn: () =>
      api.post(API.safety.report, {
        reason: reason.trim(),
        description: description.trim(),
        rideId: rideId.trim() || undefined,
      }),
    onSuccess: () => {
      setTimeout(() => router.push("/safety"), 1200);
    },
  });

  if (submitMutation.isSuccess) {
    return (
      <div className="animate-fade-in flex flex-col items-center justify-center py-20 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-white">
          <Send className="h-7 w-7" />
        </div>
        <h1 className="mb-1.5 text-xl font-semibold text-white">Report submitted</h1>
        <p className="text-sm text-white/60">Our safety team will review this shortly.</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Back to safety"
          onClick={() => router.back()}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-semibold text-white">Report Issue</h1>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-5 space-y-4">
        <Input
          label="Summary"
          placeholder="What happened?"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <Input
          label="Ride ID (optional)"
          placeholder="e.g. R-101"
          value={rideId}
          onChange={(e) => setRideId(e.target.value)}
        />
        <div>
          <label htmlFor="safety-report-desc" className="mb-1.5 block text-sm font-medium text-white/80">
            Details
          </label>
          <textarea
            id="safety-report-desc"
            placeholder="Describe what happened so our team can investigate..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-white/35 focus:outline-none focus:ring-2 focus:ring-white/15 resize-none"
          />
        </div>

        {submitMutation.isError && (
          <p role="alert" className="text-xs text-red-400">
            Could not submit your report. Please try again.
          </p>
        )}

        <Button
          type="button"
          onClick={() => submitMutation.mutate()}
          className="w-full"
          size="lg"
          loading={submitMutation.isPending}
          disabled={!reason.trim() || description.trim().length < 10}
        >
          Submit Report
        </Button>
      </div>
    </div>
  );
}

export default function SafetyReportPage() {
  return (
    <Suspense fallback={null}>
      <ReportForm />
    </Suspense>
  );
}
