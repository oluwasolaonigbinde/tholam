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

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
          Customer *
        </label>
        <select
          value={form.customerId}
          onChange={(e) =>
            setForm((f) => ({ ...f, customerId: e.target.value, guarantorId: "" }))
          }
          required
          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700"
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
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
          Guarantor *
        </label>
        <select
          value={form.guarantorId}
          onChange={(e) => setForm((f) => ({ ...f, guarantorId: e.target.value }))}
          required
          disabled={!form.customerId || guarantors.length === 0}
          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700"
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

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Principal (₦) *
          </label>
          <input
            type="number"
            min="1"
            step="1"
            value={form.principal}
            onChange={(e) => setForm((f) => ({ ...f, principal: e.target.value }))}
            required
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Interest Rate (%)
          </label>
          <input
            type="number"
            min="0"
            step="1"
            value={form.interestRatePercent}
            onChange={(e) => setForm((f) => ({ ...f, interestRatePercent: e.target.value }))}
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Total Repayable (₦)
          </label>
          <div className="px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            {totalRepayable !== "" ? `₦${Number(totalRepayable).toLocaleString()}` : "—"}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Start Date *
          </label>
          <input
            type="date"
            value={form.startDate}
            onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
            required
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            End Date *
          </label>
          <input
            type="date"
            value={form.endDate}
            onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
            required
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700"
          />
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-medium rounded-lg"
        >
          {loading ? "Creating..." : "Create Loan"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
