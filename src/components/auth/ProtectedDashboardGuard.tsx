"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Lock, ShieldAlert } from "lucide-react";
import { SamagnaLogo } from "@/components/brand/SamagnaLogo";
import { useAuthPreview } from "@/components/auth/AuthPreviewProvider";
import {
  getDashboardPathForRole,
  ROLE_DEFINITIONS,
  VERIFICATION_STATUS_META,
} from "@/data/roles";
import type { UserRole } from "@/types/auth";

interface ProtectedDashboardGuardProps {
  expectedRole: UserRole;
  children: ReactNode;
}

/**
 * Frontend Route Guard (Paired with Future Backend Enforcement):
 * Never rely only on hiding UI links for access control.
 * When Supabase is connected, Next.js Middleware + Server Components + PostgreSQL RLS
 * must independently verify the user's session and `approved_role` before serving data.
 */
export function ProtectedDashboardGuard({
  expectedRole,
  children,
}: ProtectedDashboardGuardProps) {
  const { session, isHydrated } = useAuthPreview();
  const targetRoleDef = ROLE_DEFINITIONS[expectedRole];

  if (!isHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-50 px-4">
        <div className="rounded-2xl border border-warm-border bg-white px-6 py-4 text-sm font-medium text-earth-700 shadow-xs">
          Checking role verification state...
        </div>
      </div>
    );
  }

  const isAuthorized =
    Boolean(session) &&
    session?.verificationStatus === "APPROVED" &&
    session?.approvedRole === expectedRole;

  if (isAuthorized) {
    return <>{children}</>;
  }

  const statusMeta = session
    ? VERIFICATION_STATUS_META[session.verificationStatus]
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-cream-50">
      <header className="border-b border-warm-border bg-white px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <SamagnaLogo variant="dark" showSubtitle size="sm" />
          <Link
            href="/"
            className="text-xs font-semibold text-leaf-700 hover:text-forest-950"
          >
            SAMAGNA Home
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-xl rounded-3xl border border-warm-border bg-white p-7 shadow-lg sm:p-9">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-forest-900 text-cream-50">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-leaf-700">
                Protected Role Route
              </p>
              <h1 className="font-display text-2xl font-semibold text-forest-950">
                Verification Required for {targetRoleDef.title}
              </h1>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-sage-border bg-cream-50 p-4 text-sm leading-relaxed text-earth-700">
            {!session && (
              <p>
                No active SAMAGNA preview session was found. Sign in or register
                and complete onboarding verification before accessing{" "}
                <code className="font-mono text-xs">/dashboard/{targetRoleDef.slug}</code>.
              </p>
            )}
            {session && session.verificationStatus !== "APPROVED" && (
              <p>
                Your current verification status is{" "}
                <strong className="text-forest-950">
                  {statusMeta?.label}
                </strong>
                . Only approved roles can enter protected dashboards.
              </p>
            )}
            {session &&
              session.verificationStatus === "APPROVED" &&
              session.approvedRole &&
              session.approvedRole !== expectedRole && (
                <p>
                  Your approved preview role is{" "}
                  <strong className="font-mono text-xs text-forest-950">
                    {session.approvedRole}
                  </strong>
                  , which is not authorized for{" "}
                  <strong className="font-mono text-xs text-forest-950">
                    {expectedRole}
                  </strong>
                  . Cross-role access is blocked.
                </p>
              )}
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-leaf-100/60 p-3.5 text-xs leading-relaxed text-forest-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-leaf-700" />
            <p>
              Security architecture note: Frontend route guards mirror server-side
              role verification. Once Supabase is connected, PostgreSQL RLS and
              Next.js Middleware will enforce these permissions on the server.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {session?.verificationStatus === "APPROVED" &&
              session.approvedRole && (
                <Link
                  href={getDashboardPathForRole(session.approvedRole)}
                  className="rounded-xl bg-forest-900 px-4 py-2.5 text-xs font-semibold text-cream-50 hover:bg-leaf-600"
                >
                  Go to My Approved Dashboard
                </Link>
              )}
            <Link
              href="/onboarding"
              className="rounded-xl border border-sage-border bg-cream-50 px-4 py-2.5 text-xs font-semibold text-forest-900 hover:bg-leaf-100"
            >
              Open Onboarding &amp; Verification
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-warm-border bg-white px-4 py-2.5 text-xs font-semibold text-earth-700 hover:bg-cream-50"
            >
              Back to Sign In
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
