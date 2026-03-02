"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToastContext } from "@/components/toast-provider";

type Payment = {
  id: string;
  amount: number;
  paymentDate: string;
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
        className="px-2 py-1 text-sm bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white rounded"
      >
        Approve
      </button>
      <button
        onClick={() => updateStatus("REJECTED")}
        disabled={loading}
        className="px-2 py-1 text-sm bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded"
      >
        Reject
      </button>
    </div>
  );
}
