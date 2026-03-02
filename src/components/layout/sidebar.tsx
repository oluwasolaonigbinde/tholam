"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useSession } from "next-auth/react";
import { useState } from "react";

const navItems = [
  { href: "/dashboard", label: "Home" },
  { href: "/dashboard/customers", label: "Customers" },
  { href: "/dashboard/loans", label: "Loans" },
];

const adminNavItems = [{ href: "/dashboard/staff", label: "Staff" }];

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);

  const isAdmin = session?.user?.role === "ADMIN";
  const allItems = [...navItems, ...(isAdmin ? adminNavItems : [])];

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        className="lg:hidden fixed top-4 right-4 z-40 p-2 rounded-lg bg-slate-200 dark:bg-slate-700"
        aria-label="Toggle menu"
      >
        {open ? "✕" : "☰"}
      </button>

      <aside
        className={`fixed inset-y-0 left-0 z-30 w-56 bg-slate-100 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 transform transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full pt-16 lg:pt-4">
          <nav className="flex-1 p-4 space-y-1">
            {allItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`block px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  pathname === item.href
                    ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-200"
                    : "text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="p-4 border-t border-slate-200 dark:border-slate-700">
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {session?.user?.email}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {session?.user?.role}
            </p>
            <button
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="mt-2 text-sm text-red-600 dark:text-red-400 hover:underline"
            >
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {open && (
        <div
          className="lg:hidden fixed inset-0 z-20 bg-black/30"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      )}
    </>
  );
}
