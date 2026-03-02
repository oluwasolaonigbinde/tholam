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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <Link
          href="/dashboard/customers"
          className="text-sm text-emerald-600 dark:text-emerald-400 hover:underline"
        >
          ← Back to Customers
        </Link>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
        <h1 className="text-xl font-semibold mb-4">Customer Details</h1>
        <CustomerForm customer={customer} />
      </div>

      <GuarantorSection customerId={customer.id} guarantors={customer.guarantors} />

      {customer.loans.length > 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
          <h2 className="text-lg font-semibold mb-4">Loans</h2>
          <ul className="space-y-2">
            {customer.loans.map((loan) => (
              <li key={loan.id}>
                <Link
                  href={`/dashboard/loans/${loan.id}`}
                  className="block p-3 rounded-lg border border-slate-200 dark:border-slate-600 hover:border-emerald-500"
                >
                  <span className="font-medium">
                    ₦{Number(loan.principal).toLocaleString()} → ₦
                    {Number(loan.totalRepayable).toLocaleString()}
                  </span>
                  <span
                    className={`ml-2 text-xs px-2 py-0.5 rounded ${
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
                  <span className="block text-sm text-slate-500 mt-1">
                    Guarantor: {loan.guarantor.fullName}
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
