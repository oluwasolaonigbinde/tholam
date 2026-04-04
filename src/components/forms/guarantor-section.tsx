"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToastContext } from "@/components/toast-provider";
import { DocumentUpload } from "./document-upload";

type Guarantor = {
  id: string;
  fullName: string;
  phone: string;
  relationship?: string | null;
  address?: string | null;
  documentPath?: string | null;
};

export function GuarantorSection({
  customerId,
  guarantors: initial,
}: {
  customerId: string;
  guarantors: Guarantor[];
}) {
  const router = useRouter();
  const { success, error } = useToastContext();
  const [guarantors, setGuarantors] = useState(initial);
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    relationship: "",
    address: "",
  });

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/customers/${customerId}/guarantors`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      error(data.error || "Failed to add guarantor");
      return;
    }
    setGuarantors((g) => [data, ...g]);
    setForm({ fullName: "", phone: "", relationship: "", address: "" });
    setAdding(false);
    success("Guarantor added");
    router.refresh();
  }

  async function handleUpdate(id: string, updates: Partial<Guarantor>) {
    const res = await fetch(`/api/guarantors/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (!res.ok) {
      error("Failed to update");
      return;
    }
    const data = await res.json();
    setGuarantors((g) => g.map((x) => (x.id === id ? { ...x, ...data } : x)));
    setEditing(null);
    success("Guarantor updated");
    router.refresh();
  }

  async function handleDocumentUploaded(id: string, path: string) {
    const g = guarantors.find((x) => x.id === id);
    if (!g) return;
    const res = await fetch(`/api/guarantors/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: g.fullName,
        phone: g.phone,
        relationship: g.relationship ?? "",
        address: g.address ?? "",
        documentPath: path,
      }),
    });
    if (!res.ok) {
      error("Failed to save document path");
      return;
    }
    const data = await res.json();
    setGuarantors((list) => list.map((x) => (x.id === id ? { ...x, ...data } : x)));
    router.refresh();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this guarantor?")) return;
    const res = await fetch(`/api/guarantors/${id}`, { method: "DELETE" });
    if (!res.ok) {
      error("Failed to delete");
      return;
    }
    setGuarantors((g) => g.filter((x) => x.id !== id));
    success("Guarantor deleted");
    router.refresh();
  }

  const inputClass = "w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all";

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700 p-6">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Guarantors</h2>
        {!adding && (
          <button
            onClick={() => setAdding(true)}
            className="inline-flex items-center gap-1.5 text-sm px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl shadow-sm shadow-emerald-600/20 hover:shadow-md transition-all"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Add Guarantor
          </button>
        )}
      </div>

      {adding && (
        <form onSubmit={handleAdd} className="mb-5 p-5 rounded-xl border border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/30 space-y-3">
          <input
            placeholder="Full Name *"
            value={form.fullName}
            onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
            required
            className={inputClass}
          />
          <input
            placeholder="Phone *"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            required
            className={inputClass}
          />
          <input
            placeholder="Relationship"
            value={form.relationship}
            onChange={(e) => setForm((f) => ({ ...f, relationship: e.target.value }))}
            className={inputClass}
          />
          <textarea
            placeholder="Address"
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            rows={2}
            className={inputClass}
          />
          <div className="flex gap-2 pt-1">
            <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-all">
              Save
            </button>
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="px-4 py-2 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm font-medium text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-600 transition-all"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <ul className="space-y-3">
        {guarantors.map((g) => (
          <li
            key={g.id}
            className="p-4 rounded-xl border border-slate-100 dark:border-slate-700 hover:border-slate-200 dark:hover:border-slate-600 transition-colors"
          >
            {editing === g.id ? (
              <InlineEdit
                g={g}
                onSave={(u) => handleUpdate(g.id, u)}
                onCancel={() => setEditing(null)}
              />
            ) : (
              <>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-500 dark:text-slate-300 uppercase flex-shrink-0 mt-0.5">
                    {g.fullName.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{g.fullName}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{g.phone}</p>
                    {g.relationship && (
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{g.relationship}</p>
                    )}
                  </div>
                </div>
                <div className="mt-3 pl-11">
                  <DocumentUpload
                    entity="guarantors"
                    entityId={g.id}
                    currentPath={g.documentPath}
                    onUploaded={(path) => handleDocumentUploaded(g.id, path)}
                  />
                </div>
                <div className="mt-3 pl-11 flex gap-3">
                  <button
                    onClick={() => setEditing(g.id)}
                    className="text-xs font-semibold text-slate-500 hover:text-emerald-600 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(g.id)}
                    className="text-xs font-semibold text-slate-500 hover:text-red-600 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>

      {guarantors.length === 0 && !adding && (
        <div className="text-center py-8">
          <svg className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <p className="text-sm text-slate-500">No guarantors yet.</p>
        </div>
      )}
    </div>
  );
}

function InlineEdit({
  g,
  onSave,
  onCancel,
}: {
  g: Guarantor;
  onSave: (u: Partial<Guarantor>) => void;
  onCancel: () => void;
}) {
  const [fullName, setFullName] = useState(g.fullName);
  const [phone, setPhone] = useState(g.phone);
  const [relationship, setRelationship] = useState(g.relationship ?? "");
  const [address] = useState(g.address ?? "");

  const inputClass = "w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ fullName, phone, relationship: relationship || undefined, address: address || undefined });
      }}
      className="space-y-3"
    >
      <input
        value={fullName}
        onChange={(e) => setFullName(e.target.value)}
        required
        className={inputClass}
      />
      <input
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        required
        className={inputClass}
      />
      <input
        value={relationship}
        onChange={(e) => setRelationship(e.target.value)}
        placeholder="Relationship"
        className={inputClass}
      />
      <div className="flex gap-2 pt-1">
        <button type="submit" className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 transition-colors">
          Save
        </button>
        <button type="button" onClick={onCancel} className="text-xs font-semibold text-slate-500 hover:text-slate-700 transition-colors">
          Cancel
        </button>
      </div>
    </form>
  );
}
