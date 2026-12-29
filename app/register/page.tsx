"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MdEmail, MdLock, MdPerson, MdVisibility, MdVisibilityOff } from "react-icons/md";
import AuthShell from "../components/AuthShell";

const ROLES = ["EMPLOYEE", "MANAGER", "ADMIN"];

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "EMPLOYEE",
  });
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");

  const strength = (p: string) => {
    if (!p) return null;
    if (p.length < 6) return { label: "Weak", cls: "bg-red-400", w: "w-1/4" };
    if (p.length < 8) return { label: "Fair", cls: "bg-yellow-400", w: "w-2/4" };
    if (/[A-Z]/.test(p) && /[0-9]/.test(p))
      return { label: "Strong", cls: "bg-emerald-400", w: "w-full" };
    return { label: "Good", cls: "bg-blue-400", w: "w-3/4" };
  };
  const str = strength(form.password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.name || !form.email || !form.password)
      return setError("Please fill all fields");
    if (form.password !== form.confirmPassword)
      return setError("Passwords do not match");
    if (form.password.length < 6)
      return setError("Password must be at least 6 characters");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
        }),
      });
      const data = await res.json();
      if (data.success) router.push("/login");
      else setError(data.message || "Registration failed");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const inputCls =
    "hrm-input w-full pl-9 pr-4 py-2.5 text-sm placeholder-slate-400";
  const labelCls =
    "block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide";

  return (
    <AuthShell title="Create account" subtitle="Join the HRM Portal">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-3 py-2.5 rounded-lg mb-4">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelCls}>Full Name</label>
          <div className="relative">
            <MdPerson
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              className={inputCls}
              placeholder="John Doe"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>Email</label>
          <div className="relative">
            <MdEmail
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="email"
              className={inputCls}
              placeholder="you@company.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>Role</label>
          <div className="flex gap-2">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setForm({ ...form, role: r })}
                className={`flex-1 py-2 rounded-lg border text-xs font-semibold transition-all ${
                  form.role === r
                    ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={labelCls}>Password</label>
          <div className="relative">
            <MdLock
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type={showPass ? "text" : "password"}
              className={inputCls + " pr-9"}
              placeholder="Min. 6 characters"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600 transition-colors"
            >
              {showPass ? <MdVisibilityOff size={16} /> : <MdVisibility size={16} />}
            </button>
          </div>
          {str && (
            <div className="mt-1.5">
              <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all ${str.cls} ${str.w}`} />
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{str.label}</p>
            </div>
          )}
        </div>

        <div>
          <label className={labelCls}>Confirm Password</label>
          <div className="relative">
            <MdLock
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="password"
              placeholder="Re-enter password"
              className={
                inputCls +
                (form.confirmPassword && form.confirmPassword !== form.password
                  ? " border-red-300 focus:border-red-400 focus:ring-red-100"
                  : "")
              }
              value={form.confirmPassword}
              onChange={(e) =>
                setForm({ ...form, confirmPassword: e.target.value })
              }
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="hrm-btn-primary w-full py-2.5 rounded-lg text-sm font-semibold disabled:opacity-60 flex items-center justify-center gap-2 mt-1"
        >
          {loading ? "Creating..." : "Create Account"}
        </button>
      </form>

      <p className="text-center text-slate-500 text-sm mt-5">
        Already have an account?{" "}
        <Link href="/login" className="text-blue-600 hover:text-blue-800 hover:underline font-semibold">
          Sign In
        </Link>
      </p>
    </AuthShell>
  );
}
