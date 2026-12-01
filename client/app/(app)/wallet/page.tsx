"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, ArrowUpRight, ArrowDownLeft, CreditCard, Smartphone, ArrowRight, Banknote } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { EmptyState } from "@/components/ui/empty-state";
import { cn, formatINR } from "@/lib/utils";
import { fetchWalletTransactions } from "@/lib/wallet";

const topupAmounts = [100, 200, 500, 1000];

export default function WalletPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showTopup, setShowTopup] = useState(false);
  const [selectedAmount, setSelectedAmount] = useState(200);
  const [topupMethod, setTopupMethod] = useState("upi");
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState(1100);
  const [autoPay, setAutoPay] = useState(false);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAutoPay(localStorage.getItem("yaatra-autopay") === "1");
    } catch {
      // ignore
    }
  }, []);

  const toggleAutoPay = () => {
    const next = !autoPay;
    setAutoPay(next);
    try {
      localStorage.setItem("yaatra-autopay", next ? "1" : "0");
    } catch {
      // ignore
    }
  };

  const { data: wallet, isLoading } = useQuery({
    queryKey: ["wallet-balance"],
    queryFn: async () => {
      try {
        const res = await api.get(API.wallet.balance);
        return res.data as { balance: number };
      } catch {
        return { balance: 0 };
      }
    },
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ["wallet-transactions"],
    queryFn: fetchWalletTransactions,
  });

  const topupMutation = useMutation({
    mutationFn: (amount: number) => api.post(API.wallet.topup, { amount }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wallet-balance"] });
      queryClient.invalidateQueries({ queryKey: ["wallet-transactions"] });
      setShowTopup(false);
    },
  });

  const withdrawMutation = useMutation({
    mutationFn: (amount: number) => api.post(API.wallet.withdraw, { amount }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wallet-balance"] });
      queryClient.invalidateQueries({ queryKey: ["wallet-transactions"] });
      setShowWithdraw(false);
    },
  });

  const withdrawError =
    (withdrawMutation.error as { response?: { data?: { message?: string } } })?.response?.data
      ?.message || "Withdrawal failed. Check your balance and try again.";

  const balance = wallet?.balance ?? 0;
  const recentTxns = transactions.slice(0, 3);

  return (
    <div className="animate-fade-in space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight text-white">Wallet</h1>

      <div className="rounded-2xl border border-white/15 bg-[#0e0e11] p-5 md:p-6">
        <p className="text-sm text-white/60">Available balance</p>
        <p className="mt-1 mb-4 text-3xl font-semibold text-white tabular-nums md:text-4xl">
          {isLoading ? "—" : formatINR(balance)}
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Button type="button" size="sm" onClick={() => setShowTopup(true)}>
            <Plus className="h-4 w-4" /> Add money
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setShowWithdraw(true)}>
            <ArrowUpRight className="h-4 w-4" /> Withdraw
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#0a0a0c] p-4">
        <div>
          <p className="text-sm font-semibold text-white">Auto-pay from wallet</p>
          <p className="mt-0.5 text-xs text-white/60">
            Settle ride fares automatically when a trip completes
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={autoPay}
          aria-label="Auto-pay from wallet"
          onClick={toggleAutoPay}
          className={cn(
            "relative h-7 w-12 rounded-full transition-colors cursor-pointer shrink-0",
            autoPay ? "bg-white" : "bg-white/20"
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 h-6 w-6 rounded-full transition-transform",
              autoPay ? "left-[22px] bg-black" : "left-0.5 bg-white"
            )}
          />
        </button>
      </div>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-white">Recent transactions</h2>
          {transactions.length > 0 && (
            <button
              type="button"
              onClick={() => router.push("/wallet/transactions")}
              className="inline-flex items-center gap-1 text-xs font-medium text-white/65 hover:text-white transition-colors"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {recentTxns.length > 0 ? (
          <div className="space-y-2">
            {recentTxns.map((txn) => (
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
                  {txn.amount > 0 ? (
                    <ArrowDownLeft className="h-5 w-5" />
                  ) : (
                    <ArrowUpRight className="h-5 w-5" />
                  )}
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
                  {formatINR(txn.amount)}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No transactions yet"
            description="Wallet top-ups, ride payments, and payouts appear here."
          />
        )}
      </section>

      <BottomSheet open={showTopup} onClose={() => setShowTopup(false)} title="Add money">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            {topupAmounts.map((amount) => (
              <button
                key={amount}
                type="button"
                onClick={() => setSelectedAmount(amount)}
                className={cn(
                  "rounded-xl border py-3.5 text-center text-sm font-semibold transition-colors cursor-pointer tabular-nums",
                  selectedAmount === amount
                    ? "border-white bg-white text-black"
                    : "border-white/10 bg-white/[0.04] text-white hover:border-white/25"
                )}
              >
                {formatINR(amount)}
              </button>
            ))}
          </div>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setTopupMethod("upi")}
              className={cn(
                "flex flex-1 items-center justify-center gap-2 rounded-xl border p-3.5 text-sm font-medium transition-colors cursor-pointer",
                topupMethod === "upi"
                  ? "border-white bg-white/[0.08] text-white"
                  : "border-white/10 bg-white/[0.02] text-white/65 hover:border-white/25"
              )}
            >
              <Smartphone className="h-4 w-4" /> UPI
            </button>
            <button
              type="button"
              onClick={() => setTopupMethod("card")}
              className={cn(
                "flex flex-1 items-center justify-center gap-2 rounded-xl border p-3.5 text-sm font-medium transition-colors cursor-pointer",
                topupMethod === "card"
                  ? "border-white bg-white/[0.08] text-white"
                  : "border-white/10 bg-white/[0.02] text-white/65 hover:border-white/25"
              )}
            >
              <CreditCard className="h-4 w-4" /> Card
            </button>
          </div>
          <Button
            type="button"
            className="w-full tabular-nums"
            size="lg"
            loading={topupMutation.isPending}
            onClick={() => topupMutation.mutate(selectedAmount)}
          >
            Add {formatINR(selectedAmount)}
          </Button>
          {topupMutation.isError && (
            <p role="alert" className="text-xs text-red-400">
              {(topupMutation.error as { response?: { data?: { message?: string } } })?.response?.data
                ?.message || "Top-up failed. Please try again."}
            </p>
          )}
        </div>
      </BottomSheet>

      <BottomSheet open={showWithdraw} onClose={() => setShowWithdraw(false)} title="Withdraw funds">
        <div className="space-y-4">
          <div>
            <p className="mb-2.5 text-xs text-white/60 tabular-nums">
              Available: {formatINR(balance)} · Minimum withdrawal ₹1,100
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {[1100, 2000, 5000].map((amount) => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => setWithdrawAmount(amount)}
                  className={cn(
                    "rounded-xl border py-3.5 text-center text-sm font-semibold transition-colors cursor-pointer tabular-nums",
                    withdrawAmount === amount
                      ? "border-white bg-white text-black"
                      : "border-white/10 bg-white/[0.04] text-white hover:border-white/25"
                  )}
                >
                  {formatINR(amount)}
                </button>
              ))}
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3">
                <Banknote className="h-4 w-4 text-white/50 shrink-0" />
                <input
                  type="number"
                  aria-label="Custom withdrawal amount"
                  min={1100}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-transparent py-3 text-sm text-white focus:outline-none tabular-nums"
                />
              </div>
            </div>
          </div>
          <Button
            type="button"
            className="w-full tabular-nums"
            size="lg"
            loading={withdrawMutation.isPending}
            onClick={() => withdrawMutation.mutate(withdrawAmount)}
            disabled={withdrawAmount < 1100 || withdrawAmount > balance}
          >
            Withdraw {formatINR(withdrawAmount)}
          </Button>
          {withdrawMutation.isError && (
            <p role="alert" className="text-xs text-red-400">
              {withdrawError}
            </p>
          )}
        </div>
      </BottomSheet>
    </div>
  );
}
