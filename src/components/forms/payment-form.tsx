"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToastContext } from "@/components/toast-provider";

export function PaymentForm({
  loanId,
  loanStatus,
  remainingBalance,
}: {
  loanId: string;
  loanStatus: string;
  remainingBalance: number;
}) {
  const router = useRouter();
  const { success, error } = useToastContext();
  const [loading, setLoading] = useState(false);
  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const canSubmit = loanStatus === "ACTIVE";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`/api/loans/${loanId}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(amount),
          paymentDate,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to log payment");
      }
      success("Payment logged (pending approval)");
      setAmount("");
      setPaymentDate(new Date().toISOString().slice(0, 10));
      router.refresh();
    } catch (err) {
      error(err instanceof Error ? err.message : "Failed to log payment");
    } finally {
      setLoading(false);
    }
  }

  const inputClass = "px-3.5 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all disabled:opacity-50";

  return (
    <div className="space-y-4">
      {canSubmit ? (
        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8V7m0 10v1" />
          </svg>
          Remaining balance: <span className="font-semibold">NGN {Math.max(remainingBalance, 0).toLocaleString()}</span>
        </div>
      ) : (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manual payments are disabled while loan status is {loanStatus}.
        </p>
      )}
      <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Amount (NGN) *
          </label>
          <input
            type="number"
            min="1"
            step="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            disabled={!canSubmit || loading}
            className={`w-36 ${inputClass}`}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Date *
          </label>
          <input
            type="date"
            value={paymentDate}
            onChange={(e) => setPaymentDate(e.target.value)}
            required
            disabled={!canSubmit || loading}
            className={inputClass}
          />
        </div>
        <button
          type="submit"
          disabled={!canSubmit || loading}
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold rounded-xl shadow-sm shadow-emerald-600/20 hover:shadow-md transition-all"
        >
          {loading ? "Logging..." : "Log Payment"}
        </button>
      </form>
    </div>
  );
}
