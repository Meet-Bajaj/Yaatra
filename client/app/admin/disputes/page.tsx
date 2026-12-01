"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { cn, formatINR } from "@/lib/utils";
import { BottomSheet } from "@/components/ui/bottom-sheet";

interface Dispute {
  id: string;
  bookingStatus?: string;
  paymentStatus?: string;
  fareEstimate?: number;
  createdAt?: string;
  rider?: { id: string; name: string; phone: string } | null;
  instance?: {
    ride?: {
      driver?: {
        user?: { id: string; name: string; phone: string };
      } | null;
    } | null;
  } | null;
}

export default function AdminDisputesPage() {
  const queryClient = useQueryClient();
  const [selectedDispute, setSelectedDispute] = useState<Dispute | null>(null);
  const [resolution, setResolution] = useState<string>("");

  const { data: disputes = [], isLoading } = useQuery({
    queryKey: ["admin-disputes"],
    queryFn: async () => {
      try {
        const res = await api.get(API.admin.disputes);
        const data = res.data;
        const list = Array.isArray(data) ? data : data?.disputes ?? [];
        return list as Dispute[];
      } catch {
        return [];
      }
    },
  });

  const resolveMutation = useMutation({
    mutationFn: ({ id, resolution }: { id: string; resolution: string }) =>
      api.patch(API.admin.resolveDispute(id), { resolution }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-disputes"] });
      setSelectedDispute(null);
      setResolution("");
    },
  });

  const getDriverName = (dispute: Dispute) =>
    dispute.instance?.ride?.driver?.user?.name || "—";
  const getRiderName = (dispute: Dispute) => dispute.rider?.name || "—";

  const resolutions = [
    { value: "REFUND_RIDER", label: "Refund Rider", desc: "Return the full fare to the rider's wallet" },
    { value: "PAY_DRIVER", label: "Pay Driver", desc: "Release the payment to the driver" },
    { value: "SPLIT", label: "Split Fare", desc: "Divide the disputed fare evenly" },
    { value: "DISMISS", label: "Dismiss Dispute", desc: "Close without changing payment state" },
  ];

  return (
    <div className="animate-fade-in space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight text-white">Disputes</h1>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-32 animate-shimmer rounded-2xl" />
          ))}
        </div>
      ) : disputes.length > 0 ? (
        <div className="space-y-2.5">
          {disputes.map((dispute) => (
            <button
              key={dispute.id}
              type="button"
              onClick={() => {
                setSelectedDispute(dispute);
                setResolution("");
              }}
              className="w-full rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 text-left hover:border-white/25 hover:bg-white/[0.03] transition-colors cursor-pointer touch-target"
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/15 text-red-400 shrink-0">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {dispute.paymentStatus === "FAILED" ? "Payment Failed" : "Payment Pending"}
                    </p>
                    <p className="text-xs text-white/55 tabular-nums">
                      {dispute.createdAt ? new Date(dispute.createdAt).toLocaleDateString() : ""}
                    </p>
                  </div>
                </div>
                <Badge variant="warning">{dispute.paymentStatus || "OPEN"}</Badge>
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-white/60 tabular-nums">
                <span>Rider: {getRiderName(dispute)}</span>
                <span>Driver: {getDriverName(dispute)}</span>
                {dispute.fareEstimate != null && (
                  <span className="font-medium text-white">Amount: {formatINR(dispute.fareEstimate)}</span>
                )}
              </div>
            </button>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No open disputes"
          description="Payment and trip disputes requiring admin review appear here."
        />
      )}

      <BottomSheet
        open={Boolean(selectedDispute)}
        onClose={() => {
          setSelectedDispute(null);
          setResolution("");
        }}
        title="Resolve dispute"
      >
        {selectedDispute && (
          <div className="space-y-4">
            <div className="space-y-1.5 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-xs text-white/60 tabular-nums">
              <p>
                Rider: <span className="font-medium text-white">{getRiderName(selectedDispute)}</span>
              </p>
              <p>
                Driver: <span className="font-medium text-white">{getDriverName(selectedDispute)}</span>
              </p>
              {selectedDispute.fareEstimate != null && (
                <p>
                  Amount:{" "}
                  <span className="font-medium text-white">{formatINR(selectedDispute.fareEstimate)}</span>
                </p>
              )}
            </div>

            <div className="space-y-2" role="radiogroup" aria-label="Dispute resolution">
              {resolutions.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  role="radio"
                  aria-checked={resolution === r.value}
                  onClick={() => setResolution(r.value)}
                  className={cn(
                    "w-full rounded-xl border p-3.5 text-left transition-colors cursor-pointer touch-target",
                    resolution === r.value
                      ? "border-white bg-white/[0.08]"
                      : "border-white/10 bg-white/[0.03] hover:border-white/25"
                  )}
                >
                  <p className="text-sm font-medium text-white">{r.label}</p>
                  <p className="mt-0.5 text-xs text-white/55">{r.desc}</p>
                </button>
              ))}
            </div>

            <Button
              type="button"
              className="w-full"
              size="lg"
              loading={resolveMutation.isPending}
              onClick={() => {
                if (!resolution) return;
                resolveMutation.mutate({ id: selectedDispute.id, resolution });
              }}
              disabled={!resolution}
            >
              Confirm Resolution
            </Button>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
