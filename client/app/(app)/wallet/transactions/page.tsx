"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ArrowDownLeft, RefreshCw } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { cn, formatINR } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";
import { fetchWalletTransactions, type WalletTxn } from "@/lib/wallet";

const typeIcon: Record<string, typeof ArrowUpRight> = {
  DEBIT: ArrowUpRight,
  TOPUP: ArrowDownLeft,
  CREDIT: ArrowDownLeft,
  REFUND: RefreshCw,
  ADJUSTMENT: RefreshCw,
};

export default function WalletTransactionsPage() {
  const router = useRouter();
  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ["wallet-transactions"],
    queryFn: fetchWalletTransactions,
  });

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Back to wallet"
          onClick={() => router.back()}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-semibold text-white">Transactions</h1>
      </div>

      {isLoading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-shimmer rounded-xl" />
          ))}
        </div>
      ) : transactions.length > 0 ? (
        <div className="space-y-2">
          {transactions.map((txn: WalletTxn) => {
            const Icon = typeIcon[txn.type] || ArrowUpRight;
            return (
              <div
                key={txn.id}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0c] p-3.5"
              >
                <div
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-xl shrink-0",
                    txn.amount > 0 ? "bg-emerald-500/15 text-emerald-400" : "bg-white/[0.06] text-white/65"
                  )}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{txn.description}</p>
                  <p className="text-xs text-white/55 tabular-nums">
                    {new Date(txn.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <p
                  className={cn(
                    "text-sm font-semibold tabular-nums shrink-0",
                    txn.amount > 0 ? "text-emerald-400" : "text-white"
                  )}
                >
                  {txn.amount > 0 ? "+" : ""}
                  {formatINR(Math.abs(txn.amount))}
                </p>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No transactions yet"
          description="Your wallet activity will appear here."
        />
      )}
    </div>
  );
}
