import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

const statusColors: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200",
  APPROVED: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200",
  ACTIVE: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200",
  COMPLETED: "bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200",
  REJECTED: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200",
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
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-semibold">Loans</h1>
        {isAdmin && (
          <Link
            href="/dashboard/loans/new"
            className="inline-flex items-center justify-center px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors"
          >
            New Loan
          </Link>
        )}
      </div>

      {isAdmin && (
        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/loans"
            className={`px-3 py-1 rounded-lg text-sm ${
              !statusFilter ? "bg-emerald-600 text-white" : "bg-slate-200 dark:bg-slate-700"
            }`}
          >
            All
          </Link>
          {["PENDING", "APPROVED", "ACTIVE", "COMPLETED", "REJECTED"].map((s) => (
            <Link
              key={s}
              href={`/dashboard/loans?status=${s}`}
              className={`px-3 py-1 rounded-lg text-sm ${
                statusFilter === s ? "bg-emerald-600 text-white" : "bg-slate-200 dark:bg-slate-700"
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
            className="block p-4 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 hover:border-emerald-500 transition-colors"
          >
            <p className="font-medium text-slate-900 dark:text-slate-100">
              {loan.customer.fullName}
            </p>
            <p className="text-sm text-slate-500 mt-1">
              ₦{Number(loan.principal).toLocaleString()} → ₦
              {Number(loan.totalRepayable).toLocaleString()}
            </p>
            <span
              className={`inline-block mt-2 text-xs px-2 py-0.5 rounded ${
                statusColors[loan.status] ?? "bg-slate-100"
              }`}
            >
              {loan.status}
            </span>
          </Link>
        ))}
      </div>

      {loans.length === 0 && (
        <p className="text-center text-slate-500 py-12">No loans found.</p>
      )}
    </div>
  );
}
