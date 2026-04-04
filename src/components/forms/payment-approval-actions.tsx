"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToastContext } from "@/components/toast-provider";

type Payment = {
  id: string;
  amount: number;
  paymentDate: string | Date;
  status: string;
};

export function PaymentApprovalActions({
  payment,
  isAdmin,
}: {
  payment: Payment;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const { success, error } = useToastContext();
  const [loading, setLoading] = useState(false);

  if (!isAdmin || payment.status !== "PENDING") return null;

  async function updateStatus(newStatus: "APPROVED" | "REJECTED") {
    setLoading(true);
    try {
      const res = await fetch(`/api/payments/${payment.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to update");
      }
      success(`Payment ${newStatus.toLowerCase()}`);
      router.refresh();
    } catch (err) {
      error(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex gap-2">
      <button
        onClick={() => updateStatus("APPROVED")}
        disabled={loading}
        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg shadow-sm transition-all"
      >
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
        Approve
      </button>
      <button
        onClick={() => updateStatus("REJECTED")}
        disabled={loading}
        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-lg shadow-sm transition-all"
      >
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
        Reject
      </button>
    </div>
  );
}
