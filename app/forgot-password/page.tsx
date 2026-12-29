"use client";
import { useState } from "react";
import Link from "next/link";
import AuthShell from "../components/AuthShell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [resetLink, setResetLink] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email) return setError("Please enter your email address");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forget-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (data.success) {
        setSent(true);
        if (data.resetLink) setResetLink(data.resetLink);
      } else {
        setError(data.message || "Something went wrong");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={sent ? "Check your email" : "Forgot password?"}
      subtitle={
        sent
          ? "Use the reset link to choose a new password"
          : "Enter your email and we will generate a reset link"
      }
    >
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-3 py-2.5 rounded-lg mb-4">
          {error}
        </div>
      )}

      {!sent ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Email
            </label>
            <input
              type="email"
              className="hrm-input w-full px-3 py-2.5 text-sm placeholder-slate-400"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="hrm-btn-primary w-full py-2.5 rounded-lg text-sm font-semibold disabled:opacity-60"
          >
            {loading ? "Sending..." : "Send reset link"}
          </button>
        </form>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            A password reset link was generated for <strong>{email}</strong>.
          </p>
          {resetLink && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-blue-700 mb-2">
                Reset link
              </p>
              <a
                href={resetLink}
                className="text-xs text-blue-700 break-all underline hover:text-blue-800"
              >
                {resetLink}
              </a>
            </div>
          )}
          <Link
            href={resetLink || "/reset-password"}
            className="hrm-btn-primary block w-full py-2.5 rounded-lg text-sm font-semibold text-center"
          >
            Continue to reset password
          </Link>
        </div>
      )}

      <p className="text-center text-slate-500 text-sm mt-5">
        Remember your password?{" "}
        <Link href="/login" className="text-blue-600 hover:text-blue-800 hover:underline font-semibold">
          Back to login
        </Link>
      </p>
    </AuthShell>
  );
}
