import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import Link from "next/link";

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

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link
        href="/dashboard/staff"
        className="text-sm text-emerald-600 dark:text-emerald-400 hover:underline"
      >
        ← Back to Staff
      </Link>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
        <h1 className="text-xl font-semibold">{staff.name}</h1>
        <p className="text-slate-500 dark:text-slate-400">{staff.email}</p>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {staff.assignedCustomers.length} assigned customers
        </p>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-4">Assigned Customers</h2>
        {staff.assignedCustomers.length === 0 ? (
          <p className="text-slate-500">No customers assigned.</p>
        ) : (
          <ul className="space-y-2">
            {staff.assignedCustomers.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/dashboard/customers/${c.id}`}
                  className="block p-3 rounded-lg border border-slate-200 dark:border-slate-600 hover:border-emerald-500"
                >
                  <span className="font-medium">{c.fullName}</span>
                  <span className="block text-sm text-slate-500">{c.phone}</span>
                  <span className="text-xs text-slate-400">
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
