"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, Lock } from "lucide-react";

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const linkError = searchParams.get("error");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(
    linkError === "invalid_or_expired_link"
      ? "This password reset link is invalid or has expired. Please request a new one from Sign In."
      : null,
  );
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/update-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        error?: string;
        redirectTo?: string;
      };
      if (!response.ok || !payload.ok) {
        setError(payload.error ?? "Unable to update password.");
        return;
      }
      setSuccess(true);
      window.setTimeout(() => {
        router.push(payload.redirectTo ?? "/dashboard/profile");
        router.refresh();
      }, 1000);
    } catch {
      setError("Network error while updating password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-3xl border border-warm-border bg-white p-7 shadow-lg sm:p-9">
      <h1 className="font-display text-3xl font-semibold text-forest-950">
        Set a new password
      </h1>
      <p className="mt-2 text-sm text-earth-600">
        Choose a strong password of at least 8 characters for your SAMAGNA account.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
          <span>{error}</span>
        </div>
      )}

      {success ? (
        <div
          role="status"
          className="mt-6 flex items-center gap-2.5 rounded-2xl border border-sage-border bg-leaf-100/70 p-4 text-sm font-medium text-forest-950"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-leaf-700" />
          <span>Password updated. Redirecting to your account...</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="new-password"
              className="block text-sm font-semibold text-forest-950"
            >
              New password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-earth-600" />
              <input
                id="new-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full rounded-xl border border-warm-border bg-cream-50/40 py-3 pl-10 pr-4 text-sm text-forest-950 focus:border-leaf-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-leaf-500/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="confirm-new-password"
              className="block text-sm font-semibold text-forest-950"
            >
              Confirm new password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-earth-600" />
              <input
                id="confirm-new-password"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                className="w-full rounded-xl border border-warm-border bg-cream-50/40 py-3 pl-10 pr-4 text-sm text-forest-950 focus:border-leaf-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-leaf-500/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-5 py-3.5 text-sm font-semibold text-cream-50 hover:bg-leaf-600 disabled:opacity-75"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Updating Password...
              </>
            ) : (
              "Update Password"
            )}
          </button>
        </form>
      )}

      <div className="mt-6 text-center text-xs">
        <Link href="/login" className="font-semibold text-leaf-700 hover:text-forest-950">
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
