"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useToastContext } from "@/components/toast-provider";
import { DocumentUpload } from "./document-upload";

type Staff = { id: string; name: string; email: string };

export function CustomerForm({ customer }: { customer?: { id: string; fullName: string; phone: string; email?: string | null; address?: string | null; bvn?: string | null; idType?: string | null; idNumber?: string | null; documentPath?: string | null; assignedStaffId?: string | null } }) {
  const router = useRouter();
  const { success, error } = useToastContext();
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(false);
  const [documentPath, setDocumentPath] = useState(customer?.documentPath ?? "");
  const [form, setForm] = useState({
    fullName: customer?.fullName ?? "",
    phone: customer?.phone ?? "",
    email: customer?.email ?? "",
    address: customer?.address ?? "",
    bvn: customer?.bvn ?? "",
    idType: customer?.idType ?? "",
    idNumber: customer?.idNumber ?? "",
    assignedStaffId: customer?.assignedStaffId ?? "",
  });

  useEffect(() => {
    fetch("/api/staff")
      .then((r) => (r.ok ? r.json() : []))
      .then(setStaff)
      .catch(() => setStaff([]));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const body = {
        ...form,
        assignedStaffId: form.assignedStaffId || null,
        documentPath: documentPath || null,
      };
      const url = customer ? `/api/customers/${customer.id}` : "/api/customers";
      const method = customer ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to save");
      }
      success(customer ? "Customer updated" : "Customer created");
      if (!customer) router.push(`/dashboard/customers/${data.id}`);
      else router.refresh();
    } catch (err) {
      error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setLoading(false);
    }
  }

  const inputClass = "w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all";
  const labelClass = "block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-5">
        <div>
          <label className={labelClass}>Full Name *</label>
          <input
            type="text"
            value={form.fullName}
            onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
            required
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Phone *</label>
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            required
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Email</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Address</label>
          <textarea
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            rows={2}
            className={inputClass}
          />
        </div>
      </div>

      <div className="pt-2">
        <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4">Identification</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>BVN</label>
            <input
              type="text"
              value={form.bvn}
              onChange={(e) => setForm((f) => ({ ...f, bvn: e.target.value }))}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>ID Type</label>
            <input
              type="text"
              value={form.idType}
              onChange={(e) => setForm((f) => ({ ...f, idType: e.target.value }))}
              placeholder="e.g. NIN, Voter's Card"
              className={inputClass}
            />
          </div>
        </div>
        <div className="mt-4">
          <label className={labelClass}>ID Number</label>
          <input
            type="text"
            value={form.idNumber}
            onChange={(e) => setForm((f) => ({ ...f, idNumber: e.target.value }))}
            className={inputClass}
          />
        </div>
      </div>

      {customer && (
        <div className="pt-2">
          <DocumentUpload
            entity="customers"
            entityId={customer.id}
            currentPath={documentPath}
            onUploaded={setDocumentPath}
          />
        </div>
      )}

      {staff.length > 0 && (
        <div className="pt-2">
          <label className={labelClass}>Assigned Staff</label>
          <select
            value={form.assignedStaffId}
            onChange={(e) =>
              setForm((f) => ({ ...f, assignedStaffId: e.target.value }))
            }
            className={inputClass}
          >
            <option value="">— None —</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-700/50">
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold rounded-xl shadow-sm shadow-emerald-600/20 hover:shadow-md transition-all"
        >
          {loading ? "Saving..." : customer ? "Update" : "Create"}
        </button>
        {customer && (
          <button
            type="button"
            onClick={() => router.back()}
            className="px-5 py-2.5 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm font-medium text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-600 transition-all"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
