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

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
          Full Name *
        </label>
        <input
          type="text"
          value={form.fullName}
          onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
          required
          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
          Phone *
        </label>
        <input
          type="tel"
          value={form.phone}
          onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
          required
          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
          Email
        </label>
        <input
          type="email"
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
          Address
        </label>
        <textarea
          value={form.address}
          onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
          rows={2}
          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700"
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            BVN
          </label>
          <input
            type="text"
            value={form.bvn}
            onChange={(e) => setForm((f) => ({ ...f, bvn: e.target.value }))}
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            ID Type
          </label>
          <input
            type="text"
            value={form.idType}
            onChange={(e) => setForm((f) => ({ ...f, idType: e.target.value }))}
            placeholder="e.g. NIN, Voter's Card"
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700"
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
          ID Number
        </label>
        <input
          type="text"
          value={form.idNumber}
          onChange={(e) => setForm((f) => ({ ...f, idNumber: e.target.value }))}
          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700"
        />
      </div>
      {customer && (
        <DocumentUpload
          entity="customers"
          entityId={customer.id}
          currentPath={documentPath}
          onUploaded={setDocumentPath}
        />
      )}
      {staff.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Assigned Staff
          </label>
          <select
            value={form.assignedStaffId}
            onChange={(e) =>
              setForm((f) => ({ ...f, assignedStaffId: e.target.value }))
            }
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700"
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
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-medium rounded-lg"
        >
          {loading ? "Saving..." : customer ? "Update" : "Create"}
        </button>
        {customer && (
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
