"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";

interface FormErrors {
  email?: string;
  password?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const URL_ERROR_MESSAGES: Record<string, string> = {
  auth_not_configured:
    "Authentication service is not configured yet. Please contact the administrator.",
  missing_auth_code:
    "The verification link is missing an authorization code. Please try signing in or request a new link.",
  verification_failed:
    "Email verification could not be completed or the link has expired. Please sign in or register again.",
};

const DEMO_PICKER_ENABLED =
  process.env.NEXT_PUBLIC_ENABLE_DEMO_PICKER === "true";

const DEMO_QUICK_FILL_ACCOUNTS = [
  { label: "Collector", email: "collector.demo@samagna.in" },
  { label: "Centre Manager", email: "centre.demo@samagna.in" },
  { label: "Warehouse & QC", email: "warehouse.demo@samagna.in" },
  { label: "Buyer", email: "buyer.demo@samagna.in" },
  { label: "Admin / Approver", email: "admin.demo@samagna.in" },
] as const;

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");
  const nextParam = searchParams.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(
    urlError ? URL_ERROR_MESSAGES[urlError] ?? "Authentication failed." : null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotBusy, setForgotBusy] = useState(false);
  const [forgotMessage, setForgotMessage] = useState<string | null>(null);
  const [forgotError, setForgotError] = useState<string | null>(null);

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = "Please enter your email address.";
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = "Please enter a valid email address (e.g. name@domain.org).";
    }

    if (!password) {
      nextErrors.password = "Please enter your password.";
    }

    return nextErrors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const endpoint = nextParam
        ? `/api/auth/login?next=${encodeURIComponent(nextParam)}`
        : "/api/auth/login";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        error?: string;
        redirectTo?: string;
      };

      if (!response.ok || !payload.ok) {
        setServerError(payload.error ?? "Unable to sign in. Please check your credentials.");
        return;
      }

      router.push(payload.redirectTo ?? "/dashboard/profile");
      router.refresh();
    } catch {
      setServerError("Network error while signing in. Please check your connection.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setForgotMessage(null);
    setForgotError(null);

    const targetEmail = (forgotEmail || email).trim();
    if (!EMAIL_PATTERN.test(targetEmail)) {
      setForgotError("Please enter a valid email address to receive a reset link.");
      return;
    }

    setForgotBusy(true);
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail }),
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!response.ok) {
        setForgotError(payload.error ?? "Unable to send password reset email.");
        return;
      }
      setForgotMessage(
        payload.message ??
          "If an account exists for that email address, a password reset link has been sent.",
      );
    } catch {
      setForgotError("Network error while requesting password reset.");
    } finally {
      setForgotBusy(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-leaf-700 transition-colors hover:text-forest-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf-500 rounded-lg"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to SAMAGNA Homepage
        </Link>
      </div>

      <div className="rounded-3xl border border-warm-border bg-white p-7 shadow-lg shadow-forest-950/5 sm:p-9">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-forest-800 ring-1 ring-sage-border">
            <ShieldCheck className="h-3.5 w-3.5 text-leaf-600" />
            Authorized Portal Access
          </span>
          <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-forest-950">
            Welcome back
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-earth-600">
            Sign in with your SAMAGNA account. Your assigned portal access is
            verified on the server after authentication.
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
          <div>
            <label
              htmlFor="login-email"
              className="block text-sm font-semibold text-forest-950"
            >
              Email address
            </label>
            <div className="relative mt-2">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-earth-600"
                aria-hidden="true"
              />
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) {
                    setErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                placeholder="you@samagna.org"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "login-email-error" : undefined}
                className={`w-full rounded-xl border bg-cream-50/40 py-3 pl-10 pr-4 text-sm text-forest-950 placeholder:text-earth-600/60 transition-colors focus:bg-white focus:outline-none focus:ring-2 ${
                  errors.email
                    ? "border-red-600 focus:ring-red-500/25"
                    : "border-warm-border focus:border-leaf-600 focus:ring-leaf-500/20"
                }`}
              />
            </div>
            {errors.email && (
              <p
                id="login-email-error"
                role="alert"
                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-sm font-semibold text-forest-950"
            >
              Password
            </label>
            <div className="relative mt-2">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-earth-600"
                aria-hidden="true"
              />
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) {
                    setErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                placeholder="Enter your password"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? "login-password-error" : undefined
                }
                className={`w-full rounded-xl border bg-cream-50/40 py-3 pl-10 pr-11 text-sm text-forest-950 placeholder:text-earth-600/60 transition-colors focus:bg-white focus:outline-none focus:ring-2 ${
                  errors.password
                    ? "border-red-600 focus:ring-red-500/25"
                    : "border-warm-border focus:border-leaf-600 focus:ring-leaf-500/20"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-2.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-earth-600 transition-colors hover:bg-leaf-100 hover:text-forest-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf-500"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p
                id="login-password-error"
                role="alert"
                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {errors.password}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => {
                setForgotOpen((prev) => !prev);
                if (!forgotEmail && email) setForgotEmail(email);
              }}
              className="text-sm font-semibold text-leaf-700 transition-colors hover:text-forest-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf-500 rounded-md"
            >
              Forgot password?
            </button>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-5 py-3.5 text-sm font-semibold text-cream-50 shadow-sm transition-colors hover:bg-leaf-600 disabled:cursor-not-allowed disabled:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf-500 focus-visible:ring-offset-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing In...
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        {forgotOpen && (
          <form
            onSubmit={handleForgotSubmit}
            className="mt-5 rounded-2xl border border-warm-border bg-cream-50 p-4 text-xs"
          >
            <p className="font-semibold text-forest-950">Reset your password</p>
            <p className="mt-1 text-earth-600">
              Enter your registered email address to receive a password recovery link.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="you@samagna.org"
                aria-label="Recovery email address"
                className="w-full rounded-xl border border-warm-border bg-white px-3 py-2 text-xs text-forest-950 focus:border-leaf-600 focus:outline-none focus:ring-2 focus:ring-leaf-500/20"
              />
              <button
                type="submit"
                disabled={forgotBusy}
                className="shrink-0 rounded-xl bg-forest-900 px-4 py-2 text-xs font-semibold text-cream-50 hover:bg-leaf-600 disabled:opacity-70"
              >
                {forgotBusy ? "Sending..." : "Send Reset Link"}
              </button>
            </div>
            {forgotError && (
              <p role="alert" className="mt-2 font-medium text-red-700">
                {forgotError}
              </p>
            )}
            {forgotMessage && (
              <p
                role="status"
                className="mt-2 flex items-center gap-1.5 font-medium text-forest-900"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-leaf-700" />
                {forgotMessage}
              </p>
            )}
          </form>
        )}

        <div className="mt-6 flex items-center justify-between gap-2 rounded-2xl border border-warm-border bg-cream-50/80 px-4 py-3 text-xs">
          <span className="text-earth-700">First time on SAMAGNA?</span>
          <Link
            href="/register"
            className="font-semibold text-forest-900 underline-offset-2 hover:text-leaf-700 hover:underline"
          >
            Create an account &rarr;
          </Link>
        </div>

        <div className="mt-6 border-t border-warm-border pt-5 text-xs leading-relaxed text-earth-600">
          <p>
            <strong className="font-semibold text-forest-900">
              Role-Based Access:
            </strong>{" "}
            Portal permissions (Community, Operations, or AI Audit &amp;
            Administration) are enforced strictly on the server after credential
            verification.
          </p>
        </div>

        {DEMO_PICKER_ENABLED && (
          <div className="mt-5 rounded-2xl border border-[#E7E0D2] bg-[#F6F3EA] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#204B36]">
              Demo Accounts (Hackathon Preview)
            </p>
            <p className="mt-1 text-xs text-[#102D20]/80">
              Select a role to pre-fill the email and sign in via standard Supabase Auth:
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {DEMO_QUICK_FILL_ACCOUNTS.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  onClick={() => {
                    setEmail(acct.email);
                    const hintPw = process.env.NEXT_PUBLIC_DEMO_HINT_PASSWORD;
                    if (hintPw) {
                      setPassword(hintPw);
                    }
                    setErrors({});
                    setServerError(null);
                    document.getElementById("login-password")?.focus();
                  }}
                  className="rounded-xl border border-[#E7E0D2] bg-white px-3 py-1.5 text-xs font-semibold text-[#102D20] transition-colors hover:border-[#204B36] hover:bg-[#E7E0D2]/50"
                >
                  {acct.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
