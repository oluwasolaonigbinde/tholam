"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToastContext } from "@/components/toast-provider";

export function LoanStatusActions({
  loanId,
  status,
}: {
  loanId: string;
  status: string;
}) {
  const router = useRouter();
  const { success, error } = useToastContext();
  const [loading, setLoading] = useState(false);

  async function updateStatus(newStatus: string) {
    setLoading(true);
    try {
      const res = await fetch(`/api/loans/${loanId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to update status");
      }
      success(`Status updated to ${newStatus}`);
      router.refresh();
    } catch (err) {
      error(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
        Change Status
      </p>
      <div className="flex flex-wrap gap-2">
        {status === "PENDING" && (
          <>
            <button
              onClick={() => updateStatus("APPROVED")}
              disabled={loading}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white text-sm rounded-lg"
            >
              Approve
            </button>
            <button
              onClick={() => updateStatus("REJECTED")}
              disabled={loading}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white text-sm rounded-lg"
            >
              Reject
            </button>
          </>
        )}
        {status === "APPROVED" && (
          <button
            onClick={() => updateStatus("ACTIVE")}
            disabled={loading}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white text-sm rounded-lg"
          >
            Mark Disbursed
          </button>
        )}
      </div>
    </div>
  );
}
