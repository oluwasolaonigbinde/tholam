"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useToastContext } from "@/components/toast-provider";

type Customer = { id: string; fullName: string };
type Guarantor = { id: string; fullName: string };

export function LoanForm() {
  const router = useRouter();
  const { success, error } = useToastContext();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [guarantors, setGuarantors] = useState<Guarantor[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    customerId: "",
    guarantorId: "",
    principal: "",
    interestRatePercent: "0",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: "",
  });

  const totalRepayable =
    form.principal && form.interestRatePercent
      ? Math.round(
          Number(form.principal) +
            (Number(form.principal) * Number(form.interestRatePercent)) / 100
        )
      : "";

  useEffect(() => {
    fetch("/api/customers")
      .then((r) => r.json())
      .then((list: Customer[]) => setCustomers(list))
      .catch(() => setCustomers([]));
  }, []);

  useEffect(() => {
    if (!form.customerId) {
      setGuarantors([]);
      setForm((f) => ({ ...f, guarantorId: "" }));
      return;
    }
    fetch(`/api/customers/${form.customerId}/guarantors`)
      .then((r) => r.json())
      .then((list: Guarantor[]) => {
        setGuarantors(list);
        setForm((f) => ({
          ...f,
          guarantorId: list[0]?.id ?? "",
        }));
      })
      .catch(() => setGuarantors([]));
  }, [form.customerId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/loans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: form.customerId,
          guarantorId: form.guarantorId,
          principal: Math.round(Number(form.principal)),
          interestRatePercent: Math.round(Number(form.interestRatePercent)),
          startDate: form.startDate,
          endDate: form.endDate,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to create loan");
      }
      success("Loan created");
      router.push(`/dashboard/loans/${data.id}`);
    } catch (err) {
      error(err instanceof Error ? err.message : "Failed to create loan");
    } finally {
      setLoading(false);
    }
  }

  const inputClass = "w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all";
  const labelClass = "block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className={labelClass}>Customer *</label>
        <select
          value={form.customerId}
          onChange={(e) =>
            setForm((f) => ({ ...f, customerId: e.target.value, guarantorId: "" }))
          }
          required
          className={inputClass}
        >
          <option value="">— Select —</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.fullName}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelClass}>Guarantor *</label>
        <select
          value={form.guarantorId}
          onChange={(e) => setForm((f) => ({ ...f, guarantorId: e.target.value }))}
          required
          disabled={!form.customerId || guarantors.length === 0}
          className={`${inputClass} disabled:opacity-50`}
        >
          <option value="">
            {guarantors.length === 0 ? "Add guarantors to customer first" : "— Select —"}
          </option>
          {guarantors.map((g) => (
            <option key={g.id} value={g.id}>
              {g.fullName}
            </option>
          ))}
        </select>
      </div>

      <div className="pt-2">
        <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4">Loan Amount</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className={labelClass}>Principal (₦) *</label>
            <input
              type="number"
              min="1"
              step="1"
              value={form.principal}
              onChange={(e) => setForm((f) => ({ ...f, principal: e.target.value }))}
              required
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Interest Rate (%)</label>
            <input
              type="number"
              min="0"
              step="1"
              value={form.interestRatePercent}
              onChange={(e) => setForm((f) => ({ ...f, interestRatePercent: e.target.value }))}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Total Repayable (₦)</label>
            <div className="px-3.5 py-2.5 border border-slate-100 dark:border-slate-600 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-300">
              {totalRepayable !== "" ? `₦${Number(totalRepayable).toLocaleString()}` : "—"}
            </div>
          </div>
        </div>
      </div>

      <div className="pt-2">
        <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4">Loan Period</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Start Date *</label>
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
              required
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>End Date *</label>
            <input
              type="date"
              value={form.endDate}
              onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
              required
              className={inputClass}
            />
          </div>
        </div>
      </div>

      <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-700/50">
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold rounded-xl shadow-sm shadow-emerald-600/20 hover:shadow-md transition-all"
        >
          {loading ? "Creating..." : "Create Loan"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="px-5 py-2.5 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm font-medium text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-600 transition-all"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
