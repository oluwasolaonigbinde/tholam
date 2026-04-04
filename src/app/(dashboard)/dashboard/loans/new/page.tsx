import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { LoanForm } from "@/components/forms/loan-form";

export default async function NewLoanPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");
  if (session.user.role !== "ADMIN") redirect("/dashboard");

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">New Loan</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Create a new loan application</p>
      </div>
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700 p-6 sm:p-8">
        <LoanForm />
      </div>
    </div>
  );
}
