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
      payments: { select: { id: true, amount: true, paymentDate: true, status: true, source: true, flagged: true } },
      virtualAccount: true,
    },
  });

  if (!loan) notFound();

  const isAdmin = session?.user?.role === "ADMIN";
  const hasAccess = isAdmin || loan.customer.assignedStaffId === session?.user?.id;

  if (!hasAccess) notFound();

  const { totalDue, approvedPaid, balance } = getLoanTotals(loan);
  const dueDate = loan.dueDate ?? loan.endDate;
  const canCreateManualPayments = loan.status === "ACTIVE";

  const statusStyle =
    loan.status === "ACTIVE"
      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300 border-emerald-200/50 dark:border-emerald-800/30"
      : loan.status === "COMPLETED"
        ? "bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300 border-blue-200/50 dark:border-blue-800/30"
        : loan.status === "PENDING"
          ? "bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300 border-amber-200/50 dark:border-amber-800/30"
          : loan.status === "REJECTED"
            ? "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300 border-red-200/50 dark:border-red-800/30"
            : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 border-slate-200/50 dark:border-slate-600/30";

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link
        href="/dashboard/loans"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition-colors font-medium"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
        </svg>
        Back to Loans
      </Link>

      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700 p-6 sm:p-8">
        <div className="flex items-start justify-between mb-8">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">Loan Details</h1>
          <span
            className={`text-xs font-semibold px-3 py-1.5 rounded-lg border ${statusStyle}`}
          >
            {loan.status}
          </span>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
          <div className="space-y-1">
            <dt className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Customer</dt>
            <dd>
              <Link
                href={`/dashboard/customers/${loan.customer.id}`}
                className="text-sm font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                {loan.customer.fullName}
              </Link>
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Guarantor</dt>
            <dd className="text-sm font-medium text-slate-900 dark:text-slate-100">{loan.guarantor.fullName}</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Principal</dt>
            <dd className="text-sm font-semibold text-slate-900 dark:text-slate-100">NGN {Number(loan.principal).toLocaleString()}</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Total Repayable</dt>
            <dd className="text-sm font-semibold text-slate-900 dark:text-slate-100">NGN {Number(loan.totalRepayable).toLocaleString()}</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Period</dt>
            <dd className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {new Date(loan.startDate).toLocaleDateString()} – {new Date(loan.endDate).toLocaleDateString()}
            </dd>
          </div>
          {(loan.status === "ACTIVE" || loan.status === "COMPLETED") && (
            <>
              <div className="space-y-1">
                <dt className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Due Date</dt>
                <dd className="text-sm font-medium text-slate-900 dark:text-slate-100">{new Date(dueDate).toLocaleDateString()}</dd>
              </div>
              <div className="space-y-1">
                <dt className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Balance</dt>
                <dd className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  NGN {Math.max(balance, 0).toLocaleString()} <span className="text-slate-400 font-normal">/ NGN {totalDue.toLocaleString()}</span>
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Approved Paid</dt>
                <dd className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">NGN {approvedPaid.toLocaleString()}</dd>
              </div>
            </>
          )}
          {loan.approvedBy && (
            <div className="space-y-1">
              <dt className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Approved by</dt>
              <dd className="text-sm font-medium text-slate-900 dark:text-slate-100">{loan.approvedBy.name}</dd>
            </div>
          )}
        </dl>

        {isAdmin && (
          <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-700/50">
            <LoanStatusActions loanId={loan.id} status={loan.status} />
          </div>
        )}
      </div>

      {loan.virtualAccount && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700 p-6 sm:p-8">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-5">Virtual Account</h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
            <div className="space-y-1">
              <dt className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Bank</dt>
              <dd className="text-sm font-medium text-slate-900 dark:text-slate-100">{loan.virtualAccount.bankName}</dd>
            </div>
            <div className="space-y-1">
              <dt className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Account Number</dt>
              <dd className="text-sm font-mono font-semibold text-slate-900 dark:text-slate-100">{loan.virtualAccount.accountNumber}</dd>
            </div>
            <div className="space-y-1">
              <dt className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Account Name</dt>
              <dd className="text-sm font-medium text-slate-900 dark:text-slate-100">{loan.virtualAccount.accountName}</dd>
            </div>
          </dl>
        </div>
      )}

      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700 p-6 sm:p-8">
        <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-5">Payments</h2>
        {!canCreateManualPayments && (
          <div className="mb-5 rounded-xl bg-slate-50 dark:bg-slate-900/40 px-4 py-3 text-sm text-slate-600 dark:text-slate-300 border border-slate-100 dark:border-slate-700/50">
            {loan.status === "COMPLETED"
              ? "This loan is completed. Further manual payments are disabled."
              : "Manual payments are only available while this loan is ACTIVE."}
          </div>
        )}
        <div className="mb-6">
          <PaymentForm
            loanId={loan.id}
            loanStatus={loan.status}
            remainingBalance={balance}
          />
        </div>

        <div className="overflow-x-auto -mx-6 sm:-mx-8 px-6 sm:px-8">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-700">
                <th className="text-left py-3 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Date</th>
                <th className="text-left py-3 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Amount</th>
                <th className="text-left py-3 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Source</th>
                <th className="text-left py-3 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Status</th>
                <th className="text-left py-3 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider"></th>
              </tr>
            </thead>
            <tbody>
              {loan.payments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-slate-400">
                    No payments yet
                  </td>
                </tr>
              ) : (
                loan.payments.map((p, i) => (
                  <tr
                    key={p.id}
                    className={`border-b border-slate-50 dark:border-slate-700/30 ${i % 2 === 1 ? "bg-slate-50/50 dark:bg-slate-800/50" : ""}`}
                  >
                    <td className="py-3.5 text-sm text-slate-600 dark:text-slate-300">
                      {new Date(p.paymentDate).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 text-sm font-semibold text-slate-900 dark:text-slate-100">NGN {p.amount.toLocaleString()}</td>
                    <td className="py-3.5">
                      <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                        p.source === "WEBHOOK"
                          ? "bg-violet-50 text-violet-700 dark:bg-violet-900/20 dark:text-violet-300 border-violet-200/50 dark:border-violet-800/30"
                          : "bg-slate-50 text-slate-600 dark:bg-slate-700/40 dark:text-slate-300 border-slate-200/50 dark:border-slate-600/30"
                      }`}>
                        {p.source}
                      </span>
                      {p.flagged && (
                        <span className="ml-1.5 inline-block px-2 py-1 rounded-lg text-xs font-semibold border bg-orange-50 text-orange-700 dark:bg-orange-900/20 dark:text-orange-300 border-orange-200/50 dark:border-orange-800/30">
                          FLAGGED
                        </span>
                      )}
                    </td>
                    <td className="py-3.5">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                          p.status === "APPROVED"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300 border-emerald-200/50 dark:border-emerald-800/30"
                            : p.status === "PENDING"
                              ? "bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300 border-amber-200/50 dark:border-amber-800/30"
                              : "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300 border-red-200/50 dark:border-red-800/30"
                        }`}
                      >
                        {p.status === "PENDING" ? "PENDING APPROVAL" : p.status}
                      </span>
                    </td>
                    <td className="py-3.5">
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
    </div>
  );
}
