import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function CustomersPage() {
  const session = await getServerSession(authOptions);
  const isAdmin = session?.user?.role === "ADMIN";

  const customers = await prisma.customer.findMany({
    where: isAdmin ? undefined : { assignedStaffId: session?.user?.id },
    include: {
      assignedStaff: { select: { name: true } },
      _count: { select: { loans: true, guarantors: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-semibold">Customers</h1>
        <Link
          href="/dashboard/customers/new"
          className="inline-flex items-center justify-center px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors"
        >
          Add Customer
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {customers.map((c) => (
          <Link
            key={c.id}
            href={`/dashboard/customers/${c.id}`}
            className="block p-4 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 hover:border-emerald-500 transition-colors"
          >
            <h2 className="font-medium text-slate-900 dark:text-slate-100">
              {c.fullName}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {c.phone}
            </p>
            <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
              <span>{c._count.loans} loans</span>
              <span>{c._count.guarantors} guarantors</span>
              {c.assignedStaff && (
                <span className="text-emerald-600 dark:text-emerald-400">
                  {c.assignedStaff.name}
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>

      {customers.length === 0 && (
        <p className="text-center text-slate-500 py-12">No customers yet.</p>
      )}
    </div>
  );
}
