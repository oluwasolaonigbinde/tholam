import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import Link from "next/link";

export default async function StaffPage() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "ADMIN") redirect("/dashboard");

  const staff = await prisma.user.findMany({
    where: { role: "STAFF" },
    include: {
      _count: { select: { assignedCustomers: true } },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Staff</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {staff.map((s) => (
          <Link
            key={s.id}
            href={`/dashboard/staff/${s.id}`}
            className="block p-4 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 hover:border-emerald-500 transition-colors"
          >
            <h2 className="font-medium text-slate-900 dark:text-slate-100">
              {s.name}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {s.email}
            </p>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {s._count.assignedCustomers} assigned customers
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
