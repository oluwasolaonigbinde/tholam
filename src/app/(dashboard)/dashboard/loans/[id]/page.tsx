import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getLoanTotals } from "@/lib/payments";
import Link from "next/link";
import { LoanStatusActions } from "@/components/forms/loan-status-actions";
import { PaymentForm } from "@/components/forms/payment-form";
import { PaymentApprovalActions } from "@/components/forms/payment-approval-actions";

export default async function LoanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession(authOptions);
  const { id } = await params;

  const loan = await prisma.loan.findUnique({
    where: { id },
    include: {
      customer: { select: { id: true, fullName: true, phone: true, assignedStaffId: true } },
      guarantor: { select: { id: true, fullName: true, phone: true } },
      approvedBy: { select: { name: true } },
      payments: { select: { id: true, amount: true, paymentDate: true, status: true } },
    },
  });

  if (!loan) notFound();

  const isAdmin = session?.user?.role === "ADMIN";
  const hasAccess = isAdmin || loan.customer.assignedStaffId === session?.user?.id;

  if (!hasAccess) notFound();

  const { totalDue, approvedPaid, balance } = getLoanTotals(loan);
  const dueDate = loan.dueDate ?? loan.endDate;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link
        href="/dashboard/loans"
        className="text-sm text-emerald-600 dark:text-emerald-400 hover:underline"
      >
        ← Back to Loans
      </Link>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
        <h1 className="text-xl font-semibold mb-4">Loan Details</h1>
        <dl className="space-y-2">
          <div>
            <dt className="text-sm text-slate-500">Customer</dt>
            <dd>
              <Link
                href={`/dashboard/customers/${loan.customer.id}`}
                className="text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                {loan.customer.fullName}
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Guarantor</dt>
            <dd>{loan.guarantor.fullName}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Principal</dt>
            <dd>₦{Number(loan.principal).toLocaleString()}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Total Repayable</dt>
            <dd>₦{Number(loan.totalRepayable).toLocaleString()}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Period</dt>
            <dd>
              {new Date(loan.startDate).toLocaleDateString()} –{" "}
              {new Date(loan.endDate).toLocaleDateString()}
            </dd>
          </div>
          {loan.status === "ACTIVE" && (
            <>
              <div>
                <dt className="text-sm text-slate-500">Due Date</dt>
                <dd>{new Date(dueDate).toLocaleDateString()}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Balance</dt>
                <dd>
                  ₦{balance.toLocaleString()} / ₦{totalDue.toLocaleString()}
                </dd>
              </div>
            </>
          )}
          <div>
            <dt className="text-sm text-slate-500">Status</dt>
            <dd>
              <span
                className={`inline-block px-2 py-0.5 rounded text-sm ${
                  loan.status === "ACTIVE"
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200"
                    : loan.status === "PENDING"
                      ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200"
                      : loan.status === "REJECTED"
                        ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200"
                        : "bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200"
                }`}
              >
                {loan.status}
              </span>
            </dd>
          </div>
          {loan.approvedBy && (
            <div>
              <dt className="text-sm text-slate-500">Approved by</dt>
              <dd>{loan.approvedBy.name}</dd>
            </div>
          )}
        </dl>

        {isAdmin && (
          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-700">
            <LoanStatusActions loanId={loan.id} status={loan.status} />
          </div>
        )}
      </div>

      {loan.status === "ACTIVE" && (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
          <h2 className="text-lg font-semibold mb-4">Payments</h2>
          <div className="mb-4">
            <PaymentForm loanId={loan.id} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700">
                  <th className="text-left py-2 text-slate-500">Date</th>
                  <th className="text-left py-2 text-slate-500">Amount</th>
                  <th className="text-left py-2 text-slate-500">Status</th>
                  <th className="text-left py-2 text-slate-500"></th>
                </tr>
              </thead>
              <tbody>
                {loan.payments.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-4 text-slate-500">
                      No payments yet
                    </td>
                  </tr>
                ) : (
                  loan.payments.map((p) => (
                    <tr
                      key={p.id}
                      className="border-b border-slate-100 dark:border-slate-700"
                    >
                      <td className="py-2">
                        {new Date(p.paymentDate).toLocaleDateString()}
                      </td>
                      <td className="py-2">₦{p.amount.toLocaleString()}</td>
                      <td className="py-2">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-xs ${
                            p.status === "APPROVED"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200"
                              : p.status === "PENDING"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200"
                                : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-2">
                        <PaymentApprovalActions
                          payment={p}
                          isAdmin={isAdmin}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
