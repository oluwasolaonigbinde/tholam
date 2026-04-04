"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToastContext } from "@/components/toast-provider";

const UNASSIGN_VALUE = "__unassign__";

export type OtherStaffOption = { id: string; name: string };

type Props = {
  staffId: string;
  staffName: string;
  assignedCount: number;
  otherStaff: OtherStaffOption[];
};

export function ReassignCustomersSection({
  staffId,
  staffName,
  assignedCount,
  otherStaff,
}: Props) {
  const router = useRouter();
  const { success, error } = useToastContext();
  const [selectValue, setSelectValue] = useState("");
  const [loading, setLoading] = useState(false);

  const hasTargets = otherStaff.length > 0;
  const canAct = assignedCount > 0 && selectValue !== "" && (selectValue === UNASSIGN_VALUE || otherStaff.some((s) => s.id === selectValue));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canAct || loading) return;

    const assigneeId =
      selectValue === UNASSIGN_VALUE ? null : selectValue;
    const targetName =
      assigneeId === null
        ? null
        : otherStaff.find((s) => s.id === assigneeId)?.name ?? "selected staff";

    const confirmMessage =
      assigneeId === null
        ? `Unassign all ${assignedCount} customers from ${staffName}?`
        : `Reassign ${assignedCount} customers from ${staffName} to ${targetName}?`;

    if (!window.confirm(confirmMessage)) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/staff/${staffId}/reassign-customers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assigneeId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data.error === "string" ? data.error : "Request failed");
      }
      success(typeof data.message === "string" ? data.message : "Done");
      setSelectValue("");
      router.refresh();
    } catch (err) {
      error(err instanceof Error ? err.message : "Failed to reassign");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all disabled:opacity-60 disabled:cursor-not-allowed";
  const labelClass = "block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5";

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700 p-6">
      <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
        Bulk reassignment
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
        Move every customer currently assigned to this staff member to someone else, or clear their assignment (e.g. when they leave).
      </p>

      {assignedCount === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400 py-2">
          No customers are assigned to this staff member.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reassign-target" className={labelClass}>
              New assignee
            </label>
            <select
              id="reassign-target"
              value={selectValue}
              onChange={(e) => setSelectValue(e.target.value)}
              disabled={loading}
              className={inputClass}
            >
              <option value="">— Select staff or unassign —</option>
              {otherStaff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
              <option value={UNASSIGN_VALUE}>Unassign all (no staff)</option>
            </select>
            {!hasTargets && (
              <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
                There is no other staff to reassign to. Use “Unassign all” or add another staff member first.
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={!canAct || loading}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl shadow-sm shadow-emerald-600/20 transition-all"
          >
            {loading ? "Applying…" : "Apply to all assigned customers"}
          </button>
        </form>
      )}
    </div>
  );
}
