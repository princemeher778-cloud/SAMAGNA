"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { useAuthPreview } from "@/components/auth/AuthPreviewProvider";

interface FormErrors {
  email?: string;
  password?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm() {
  const router = useRouter();
  const { startPreviewSession } = useAuthPreview();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [devNoticeVisible, setDevNoticeVisible] = useState(false);
  const [forgotPasswordNotice, setForgotPasswordNotice] = useState(false);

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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setDevNoticeVisible(false);

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    // Simulate brief submission processing before showing the honest dev notice
    window.setTimeout(() => {
      setIsSubmitting(false);
      setDevNoticeVisible(true);
    }, 450);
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
            determined automatically after backend verification.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
          {/* Email Address */}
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

          {/* Password */}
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

          {/* Remember Me & Forgot Password */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <label
              htmlFor="remember-me"
              className="inline-flex cursor-pointer items-center gap-2 text-sm text-earth-700"
            >
              <input
                id="remember-me"
                name="rememberMe"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-warm-border text-forest-900 accent-forest-900 focus:ring-2 focus:ring-leaf-500"
              />
              <span>Remember me</span>
            </label>

            <button
              type="button"
              onClick={() => setForgotPasswordNotice((prev) => !prev)}
              className="text-sm font-semibold text-leaf-700 transition-colors hover:text-forest-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf-500 rounded-md"
            >
              Forgot password?
            </button>
          </div>

          {forgotPasswordNotice && (
            <div
              role="status"
              className="rounded-xl border border-warm-border bg-cream-50 p-3.5 text-xs leading-relaxed text-earth-700"
            >
              Password reset will be enabled once SAMAGNA backend
              authentication is connected. In the meantime, contact your cluster
              or system administrator for account assistance.
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-5 py-3.5 text-sm font-semibold text-cream-50 shadow-sm transition-colors hover:bg-leaf-600 disabled:cursor-not-allowed disabled:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf-500 focus-visible:ring-offset-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Checking Authentication Status...
              </>
            ) : (
              "Sign In"
            )}
          </button>

          {/* Honest Development Notice on Submit (no fake auth) */}
          {devNoticeVisible && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl border border-sage-border bg-leaf-100/70 p-4 text-xs leading-relaxed text-forest-950"
            >
              <div className="flex items-start gap-2.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-leaf-700" />
                <div>
                  <p className="font-semibold text-forest-950">
                    Development Preview &mdash; Backend Authentication Not Connected
                  </p>
                  <p className="mt-1 text-earth-700">
                    Your form input was validated locally, but no sign-in
                    session was created because backend authentication is not
                    wired yet. Once connected, your verified role will be loaded
                    from the database to redirect you to your authorized portal.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const inferredName =
                          email.split("@")[0]?.replace(/[._-]+/g, " ") ||
                          "SAMAGNA Member";
                        startPreviewSession(inferredName, email);
                        router.push("/onboarding");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-forest-900 px-3.5 py-2 text-xs font-semibold text-cream-50 transition-colors hover:bg-leaf-600"
                    >
                      Launch Onboarding Preview
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </form>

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
      </div>
    </div>
  );
}
