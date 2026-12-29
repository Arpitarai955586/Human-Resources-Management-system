"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function DashboardRedirect() {
  const router = useRouter();

  useEffect(() => {
    const go = async () => {
      try {
        const res = await fetch("/api/auth/me");
        const data = await res.json();
        if (!data.success || !data.data) {
          localStorage.removeItem("hrm_user");
          router.replace("/login");
          return;
        }
        localStorage.setItem("hrm_user", JSON.stringify(data.data));
        router.replace(
          data.data.role === "ADMIN" ? "/dashboard/admin" : "/dashboard/employee"
        );
      } catch {
        router.replace("/login");
      }
    };
    go();
  }, [router]);

  return (
    <div className="min-h-screen bg-[#eef3fb] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-[#eab308] text-slate-950 font-black text-xs flex items-center justify-center shadow-sm animate-pulse">
          HR
        </div>
        <p className="text-xs text-slate-400 font-semibold tracking-wider uppercase">
          Loading workspace...
        </p>
      </div>
    </div>
  );
}
