import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { CustomerForm } from "@/components/forms/customer-form";
import { GuarantorSection } from "@/components/forms/guarantor-section";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession(authOptions);
  const { id } = await params;

  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      assignedStaff: { select: { id: true, name: true, email: true } },
      guarantors: true,
      loans: { include: { guarantor: { select: { fullName: true } } } },
    },
  });

  if (!customer) notFound();

  const isAdmin = session?.user?.role === "ADMIN";
  const isAssigned = customer.assignedStaffId === session?.user?.id;
  if (!isAdmin && !isAssigned) notFound();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        href="/dashboard/customers"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition-colors font-medium"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
        </svg>
        Back to Customers
      </Link>

      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700 p-6 sm:p-8">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-6">Customer Details</h1>
        <CustomerForm customer={customer} />
      </div>

      <GuarantorSection customerId={customer.id} guarantors={customer.guarantors} />

      {customer.loans.length > 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700 p-6">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">Loans</h2>
          <ul className="space-y-2">
            {customer.loans.map((loan) => (
              <li key={loan.id}>
                <Link
                  href={`/dashboard/loans/${loan.id}`}
                  className="flex items-center justify-between p-4 rounded-xl border border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all hover:border-slate-200 dark:hover:border-slate-600"
                >
                  <div>
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      ₦{Number(loan.principal).toLocaleString()} → ₦
                      {Number(loan.totalRepayable).toLocaleString()}
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Guarantor: {loan.guarantor.fullName}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                      loan.status === "ACTIVE"
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300 border border-emerald-200/50 dark:border-emerald-800/30"
                        : loan.status === "PENDING"
                          ? "bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300 border border-amber-200/50 dark:border-amber-800/30"
                          : loan.status === "REJECTED"
                            ? "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300 border border-red-200/50 dark:border-red-800/30"
                            : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 border border-slate-200/50 dark:border-slate-600/30"
                    }`}
                  >
                    {loan.status}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
