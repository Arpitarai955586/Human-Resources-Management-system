"use client";
import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AuthShell from "../components/AuthShell";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [manualToken, setManualToken] = useState("");
  const token = searchParams.get("token") || manualToken;
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!token) return setError("Invalid or missing reset token");
    if (!form.password) return setError("Please enter a new password");
    if (form.password.length < 6)
      return setError("Password must be at least 6 characters");
    if (form.password !== form.confirmPassword)
      return setError("Passwords do not match");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password: form.password }),
      });
      const data = await res.json();
      if (data.success) {
        setDone(true);
        setTimeout(() => router.push("/login"), 2000);
      } else {
        setError(data.message || "Reset failed. Link may be expired.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={done ? "Password reset" : "Reset password"}
      subtitle={
        done
          ? "You can now sign in with your new password"
          : "Create a new password for your account"
      }
    >
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-3 py-2.5 rounded-lg mb-4">
          {error}
        </div>
      )}

      {!done ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          {!token && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                Reset token
              </label>
              <input
                type="text"
                className="hrm-input w-full px-3 py-2.5 text-sm font-mono"
                placeholder="Paste your reset token"
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              New password
            </label>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                className="hrm-input w-full px-3 py-2.5 text-sm"
                placeholder="Min. 6 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 hover:text-blue-600"
                onClick={() => setShowPass(!showPass)}
              >
                {showPass ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Confirm password
            </label>
            <input
              type="password"
              className="hrm-input w-full px-3 py-2.5 text-sm"
              placeholder="Re-enter new password"
              value={form.confirmPassword}
              onChange={(e) =>
                setForm({ ...form, confirmPassword: e.target.value })
              }
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="hrm-btn-primary w-full py-2.5 rounded-lg text-sm font-semibold disabled:opacity-60"
          >
            {loading ? "Resetting..." : "Reset password"}
          </button>
        </form>
      ) : (
        <p className="text-sm text-slate-600">Redirecting to login...</p>
      )}

      {!done && (
        <p className="text-center text-slate-500 text-sm mt-5">
          <Link href="/login" className="text-blue-600 hover:text-blue-800 hover:underline font-semibold">
            Back to login
          </Link>
        </p>
      )}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#eef3fb] flex items-center justify-center">
          <p className="text-sm text-slate-500">Loading reset form...</p>
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
