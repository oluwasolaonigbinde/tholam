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

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Guarantors</h2>
        {!adding && (
          <button
            onClick={() => setAdding(true)}
            className="text-sm px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg"
          >
            Add Guarantor
          </button>
        )}
      </div>

      {adding && (
        <form onSubmit={handleAdd} className="mb-4 p-4 rounded-lg border border-slate-200 dark:border-slate-600 space-y-3">
          <input
            placeholder="Full Name *"
            value={form.fullName}
            onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
            required
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700"
          />
          <input
            placeholder="Phone *"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            required
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700"
          />
          <input
            placeholder="Relationship"
            value={form.relationship}
            onChange={(e) => setForm((f) => ({ ...f, relationship: e.target.value }))}
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700"
          />
          <textarea
            placeholder="Address"
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            rows={2}
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700"
          />
          <div className="flex gap-2">
            <button type="submit" className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-sm">
              Save
            </button>
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="px-3 py-1.5 border border-slate-300 dark:border-slate-600 rounded-lg text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <ul className="space-y-2">
        {guarantors.map((g) => (
          <li
            key={g.id}
            className="p-3 rounded-lg border border-slate-200 dark:border-slate-600"
          >
            {editing === g.id ? (
              <InlineEdit
                g={g}
                onSave={(u) => handleUpdate(g.id, u)}
                onCancel={() => setEditing(null)}
              />
            ) : (
              <>
                <p className="font-medium">{g.fullName}</p>
                <p className="text-sm text-slate-500">{g.phone}</p>
                {g.relationship && (
                  <p className="text-sm text-slate-500">{g.relationship}</p>
                )}
                <div className="mt-2">
                  <DocumentUpload
                    entity="guarantors"
                    entityId={g.id}
                    currentPath={g.documentPath}
                    onUploaded={(path) => handleDocumentUploaded(g.id, path)}
                  />
                </div>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => setEditing(g.id)}
                    className="text-sm text-emerald-600 hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(g.id)}
                    className="text-sm text-red-600 hover:underline"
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
        <p className="text-slate-500 text-sm">No guarantors yet.</p>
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
  const [address, setAddress] = useState(g.address ?? "");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ fullName, phone, relationship: relationship || undefined, address: address || undefined });
      }}
      className="space-y-2"
    >
      <input
        value={fullName}
        onChange={(e) => setFullName(e.target.value)}
        required
        className="w-full px-2 py-1 border rounded text-sm"
      />
      <input
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        required
        className="w-full px-2 py-1 border rounded text-sm"
      />
      <input
        value={relationship}
        onChange={(e) => setRelationship(e.target.value)}
        placeholder="Relationship"
        className="w-full px-2 py-1 border rounded text-sm"
      />
      <div className="flex gap-2">
        <button type="submit" className="text-sm text-emerald-600 hover:underline">
          Save
        </button>
        <button type="button" onClick={onCancel} className="text-sm text-slate-500 hover:underline">
          Cancel
        </button>
      </div>
    </form>
  );
}
