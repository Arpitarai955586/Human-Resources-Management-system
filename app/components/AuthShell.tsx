"use client";

import type { ReactNode } from "react";
import { HiOutlineUserGroup } from "react-icons/hi";

export default function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#eef3fb] lg:grid lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-[#0a101f] px-12 py-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-16 top-16 h-56 w-56 rounded-full bg-[#2563eb]/20" />
        <div className="absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-[#eab308]/10" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#eab308] text-sm font-black text-slate-950">
            HR
          </div>
          <div>
            <p className="text-lg font-bold tracking-wide">HRM Portal</p>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              Human Resource Management
            </p>
          </div>
        </div>

        <div className="relative max-w-md">
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2563eb]">
            <HiOutlineUserGroup size={28} />
          </div>
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">
            People operations, in one workspace.
          </h2>
          <p className="mt-4 text-sm leading-6 text-slate-300">
            Sign in to manage employees, attendance, announcements, and daily HR
            work from a single dashboard.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-3 text-sm">
            {[
              "Employee records",
              "Attendance tracking",
              "Company announcements",
              "Role-based access",
            ].map((item) => (
              <div
                key={item}
                className="rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-slate-200 transition-all hover:border-[#eab308]/50 hover:bg-[#2563eb]/25 hover:text-white"
              >
                {item}
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-slate-500">
          Secure login for administrators and employees
        </p>
      </aside>

      <main className="flex min-h-screen items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center lg:hidden">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#eab308] text-sm font-black text-slate-950">
              HR
            </div>
            <h1 className="text-xl font-bold text-slate-900">{title}</h1>
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          </div>

          <div className="hidden lg:block mb-8">
            <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          </div>

          <div className="hrm-card p-6">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
