import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

const statusColors: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300 border border-amber-200/50 dark:border-amber-800/30",
  APPROVED: "bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300 border border-blue-200/50 dark:border-blue-800/30",
  ACTIVE: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300 border border-emerald-200/50 dark:border-emerald-800/30",
  COMPLETED: "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300 border border-slate-200/50 dark:border-slate-600/30",
  REJECTED: "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300 border border-red-200/50 dark:border-red-800/30",
};

export default async function LoansPage(props: {
  searchParams: Promise<{ status?: string }>;
}) {
  const session = await getServerSession(authOptions);
  const searchParams = await props.searchParams;
  const statusFilter = searchParams?.status;
  const isAdmin = session?.user?.role === "ADMIN";

  const loans = await prisma.loan.findMany({
    where: {
      ...(isAdmin ? {} : { customer: { assignedStaffId: session?.user?.id } }),
      ...(statusFilter ? { status: statusFilter as "PENDING" | "APPROVED" | "ACTIVE" | "COMPLETED" | "REJECTED" } : {}),
    },
    include: {
      customer: { select: { id: true, fullName: true, phone: true } },
      guarantor: { select: { fullName: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Loans</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{loans.length} {statusFilter ? statusFilter.toLowerCase() : "total"} loans</p>
        </div>
        {isAdmin && (
          <Link
            href="/dashboard/loans/new"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl shadow-sm shadow-emerald-600/20 hover:shadow-md transition-all"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            New Loan
          </Link>
        )}
      </div>

      {isAdmin && (
        <div className="flex flex-wrap gap-2 p-1 bg-white dark:bg-slate-800 rounded-xl border border-slate-200/60 dark:border-slate-700 shadow-card">
          <Link
            href="/dashboard/loans"
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              !statusFilter
                ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-sm"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50"
            }`}
          >
            All
          </Link>
          {["PENDING", "APPROVED", "ACTIVE", "COMPLETED", "REJECTED"].map((s) => (
            <Link
              key={s}
              href={`/dashboard/loans?status=${s}`}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                statusFilter === s
                  ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50"
              }`}
            >
              {s}
            </Link>
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loans.map((loan) => (
          <Link
            key={loan.id}
            href={`/dashboard/loans/${loan.id}`}
            className="card-hover block p-5 bg-white dark:bg-slate-800 rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700 hover:shadow-card-hover hover:border-slate-300 dark:hover:border-slate-600"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-sm font-bold text-blue-600 dark:text-blue-400 uppercase">
                  {loan.customer.fullName.charAt(0)}
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {loan.customer.fullName}
                </p>
              </div>
            </div>
            <div className="space-y-2 pl-[52px]">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs text-slate-400">Principal</span>
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  ₦{Number(loan.principal).toLocaleString()}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs text-slate-400">Repayable</span>
                <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  ₦{Number(loan.totalRepayable).toLocaleString()}
                </span>
              </div>
            </div>
            <div className="mt-4 pl-[52px]">
              <span
                className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-lg ${
                  statusColors[loan.status] ?? "bg-slate-100"
                }`}
              >
                {loan.status}
              </span>
            </div>
          </Link>
        ))}
      </div>

      {loans.length === 0 && (
        <div className="text-center py-20 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700">
          <svg className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">No loans found</p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Try adjusting your filters</p>
        </div>
      )}
    </div>
  );
}
