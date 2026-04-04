import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { ReassignCustomersSection } from "@/components/reassign-customers-section";

export default async function StaffDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "ADMIN") notFound();

  const { id } = await params;
  const staff = await prisma.user.findUnique({
    where: { id, role: "STAFF" },
    include: {
      assignedCustomers: {
        include: {
          _count: { select: { loans: true } },
        },
      },
    },
  });

  if (!staff) notFound();

  const otherStaff = await prisma.user.findMany({
    where: { role: "STAFF", id: { not: staff.id } },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  const assignedCount = staff.assignedCustomers.length;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link
        href="/dashboard/staff"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition-colors font-medium"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
        </svg>
        Back to Staff
      </Link>

      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700 p-6 sm:p-8">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-violet-50 dark:bg-violet-900/20 flex items-center justify-center text-base font-bold text-violet-600 dark:text-violet-400 uppercase">
            {staff.name?.charAt(0) ?? "?"}
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">{staff.name}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{staff.email}</p>
          </div>
        </div>
        <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-700/50">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              {staff.assignedCustomers.length} assigned customers
            </p>
          </div>
        </div>
      </div>

      <ReassignCustomersSection
        staffId={staff.id}
        staffName={staff.name}
        assignedCount={assignedCount}
        otherStaff={otherStaff}
      />

      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700 p-6">
        <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
          Assigned Customers
        </h2>
        {staff.assignedCustomers.length === 0 ? (
          <div className="text-center py-10">
            <svg className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <p className="text-sm text-slate-500">No customers assigned.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {staff.assignedCustomers.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/dashboard/customers/${c.id}`}
                  className="flex items-center justify-between p-4 rounded-xl border border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all hover:border-slate-200 dark:hover:border-slate-600"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-500 dark:text-slate-300 uppercase">
                      {c.fullName.charAt(0)}
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{c.fullName}</span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">{c.phone}</span>
                    </div>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300">
                    {c._count.loans} loans
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
