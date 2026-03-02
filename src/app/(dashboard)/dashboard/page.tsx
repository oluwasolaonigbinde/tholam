import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const isAdmin = session?.user?.role === "ADMIN";

  const [customersCount, loansCount, pendingLoans] = await Promise.all([
    prisma.customer.count({
      where: isAdmin ? undefined : { assignedStaffId: session?.user?.id },
    }),
    prisma.loan.count({
      where: isAdmin ? undefined : { customer: { assignedStaffId: session?.user?.id } },
    }),
    prisma.loan.count({ where: { status: "PENDING" } }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Link
          href="/dashboard/customers"
          className="block p-4 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 hover:border-emerald-500 transition-colors"
        >
          <p className="text-sm text-slate-500 dark:text-slate-400">Customers</p>
          <p className="text-2xl font-semibold">{customersCount}</p>
        </Link>
        <Link
          href="/dashboard/loans"
          className="block p-4 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 hover:border-emerald-500 transition-colors"
        >
          <p className="text-sm text-slate-500 dark:text-slate-400">Loans</p>
          <p className="text-2xl font-semibold">{loansCount}</p>
        </Link>
        {isAdmin && (
          <Link
            href="/dashboard/loans?status=PENDING"
            className="block p-4 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 hover:border-amber-500 transition-colors"
          >
            <p className="text-sm text-slate-500 dark:text-slate-400">Pending Approval</p>
            <p className="text-2xl font-semibold">{pendingLoans}</p>
          </Link>
        )}
      </div>
    </div>
  );
}
