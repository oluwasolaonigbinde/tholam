import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { CustomerForm } from "@/components/forms/customer-form";

export default async function NewCustomerPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Add Customer</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Create a new customer record</p>
      </div>
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700 p-6 sm:p-8">
        <CustomerForm />
      </div>
    </div>
  );
}
