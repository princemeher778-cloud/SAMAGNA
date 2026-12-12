"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
  UserPlus,
} from "lucide-react";

interface RegisterErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RegisterForm() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): RegisterErrors => {
    const nextErrors: RegisterErrors = {};

    if (!fullName.trim() || fullName.trim().length < 2) {
      nextErrors.fullName = "Please enter your full name.";
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      nextErrors.email = "Please enter your email address.";
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = "Please enter a valid email address.";
    }

    if (!password || password.length < 8) {
      nextErrors.password = "Please enter a password of at least 8 characters.";
    }

    if (confirmPassword !== password) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    return nextErrors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);
    setSuccessMessage(null);

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        error?: string;
        message?: string;
        requiresEmailConfirmation?: boolean;
      };

      if (!response.ok || !payload.ok) {
        setServerError(payload.error ?? "Registration failed. Please try again.");
        return;
      }

      if (payload.requiresEmailConfirmation) {
        setSuccessMessage(
          payload.message ??
            "Account created. Please check your email and click the verification link before signing in.",
        );
        return;
      }

      router.push("/dashboard/profile");
      router.refresh();
    } catch {
      setServerError("Network error while registering. Please check your connection.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <div className="mb-6 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-leaf-700 transition-colors hover:text-forest-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf-500"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Homepage
        </Link>
        <Link
          href="/login"
          className="text-sm font-semibold text-forest-900 hover:text-leaf-700"
        >
          Sign In
        </Link>
      </div>

      <div className="rounded-3xl border border-warm-border bg-white p-7 shadow-lg shadow-forest-950/5 sm:p-9">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-forest-800 ring-1 ring-sage-border">
            <UserPlus className="h-3.5 w-3.5 text-leaf-600" />
            New Member Registration
          </span>
          <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-forest-950">
            Create your account
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-earth-600">
            Register with your email address. After email verification, an
            administrator or community workflow verifies your SAMAGNA role.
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

        {successMessage ? (
          <div
            role="status"
            aria-live="polite"
            className="mt-6 rounded-2xl border border-sage-border bg-leaf-100/70 p-5 text-sm leading-relaxed text-forest-950"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-leaf-700" />
              <div>
                <p className="font-semibold">Check your email to verify</p>
                <p className="mt-1 text-xs text-earth-700">{successMessage}</p>
                <Link
                  href="/login"
                  className="mt-4 inline-flex items-center rounded-xl bg-forest-900 px-4 py-2 text-xs font-semibold text-cream-50 hover:bg-leaf-600"
                >
                  Go to Sign In
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
            <div>
              <label
                htmlFor="register-name"
                className="block text-sm font-semibold text-forest-950"
              >
                Full name
              </label>
              <div className="relative mt-1.5">
                <User
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-earth-600"
                  aria-hidden="true"
                />
                <input
                  id="register-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (errors.fullName) {
                      setErrors((prev) => ({ ...prev, fullName: undefined }));
                    }
                  }}
                  placeholder="Enter your full name"
                  aria-invalid={Boolean(errors.fullName)}
                  className={`w-full rounded-xl border bg-cream-50/40 py-3 pl-10 pr-4 text-sm text-forest-950 placeholder:text-earth-600/60 focus:bg-white focus:outline-none focus:ring-2 ${
                    errors.fullName
                      ? "border-red-600 focus:ring-red-500/25"
                      : "border-warm-border focus:border-leaf-600 focus:ring-leaf-500/20"
                  }`}
                />
              </div>
              {errors.fullName && (
                <p
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {errors.fullName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="block text-sm font-semibold text-forest-950"
              >
                Email address
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-earth-600"
                  aria-hidden="true"
                />
                <input
                  id="register-email"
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
                  className={`w-full rounded-xl border bg-cream-50/40 py-3 pl-10 pr-4 text-sm text-forest-950 placeholder:text-earth-600/60 focus:bg-white focus:outline-none focus:ring-2 ${
                    errors.email
                      ? "border-red-600 focus:ring-red-500/25"
                      : "border-warm-border focus:border-leaf-600 focus:ring-leaf-500/20"
                  }`}
                />
              </div>
              {errors.email && (
                <p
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
                htmlFor="register-password"
                className="block text-sm font-semibold text-forest-950"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-earth-600"
                  aria-hidden="true"
                />
                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) {
                      setErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                  placeholder="Minimum 8 characters"
                  aria-invalid={Boolean(errors.password)}
                  className={`w-full rounded-xl border bg-cream-50/40 py-3 pl-10 pr-11 text-sm text-forest-950 placeholder:text-earth-600/60 focus:bg-white focus:outline-none focus:ring-2 ${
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
                  className="absolute right-2.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-earth-600 hover:bg-leaf-100 hover:text-forest-950"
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
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {errors.password}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="register-confirm-password"
                className="block text-sm font-semibold text-forest-950"
              >
                Confirm password
              </label>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-earth-600"
                  aria-hidden="true"
                />
                <input
                  id="register-confirm-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword) {
                      setErrors((prev) => ({
                        ...prev,
                        confirmPassword: undefined,
                      }));
                    }
                  }}
                  placeholder="Re-enter your password"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  className={`w-full rounded-xl border bg-cream-50/40 py-3 pl-10 pr-4 text-sm text-forest-950 placeholder:text-earth-600/60 focus:bg-white focus:outline-none focus:ring-2 ${
                    errors.confirmPassword
                      ? "border-red-600 focus:ring-red-500/25"
                      : "border-warm-border focus:border-leaf-600 focus:ring-leaf-500/20"
                  }`}
                />
              </div>
              {errors.confirmPassword && (
                <p
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-5 py-3.5 text-sm font-semibold text-cream-50 shadow-sm transition-colors hover:bg-leaf-600 disabled:cursor-not-allowed disabled:opacity-75"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating Account...
                </>
              ) : (
                "Create Account"
              )}
            </button>
          </form>
        )}

        <div className="mt-6 flex items-center justify-between gap-2 rounded-2xl border border-warm-border bg-cream-50/80 px-4 py-3 text-xs">
          <span className="text-earth-700">Already have an account?</span>
          <Link
            href="/login"
            className="font-semibold text-forest-900 underline-offset-2 hover:text-leaf-700 hover:underline"
          >
            Sign in &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
