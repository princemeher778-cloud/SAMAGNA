import Link from "next/link";
import { Lock, ShieldAlert } from "lucide-react";
import { SamagnaLogo } from "@/components/brand/SamagnaLogo";
import { getDashboardPathForRole, ROLE_DEFINITIONS } from "@/data/roles";
import type { VerifiedAppUser } from "@/lib/auth/profile-sync";
import type { UserRole } from "@/types/auth";

interface ProtectedDashboardGuardProps {
  expectedRole: UserRole;
  verifiedSession: VerifiedAppUser;
}

/**
 * Server-enforced role boundary view.
 * Rendered by `/dashboard/[role]/page.tsx` when an authenticated user's
 * verified database role does not match the requested dashboard.
 */
export function ProtectedDashboardGuard({
  expectedRole,
  verifiedSession,
}: ProtectedDashboardGuardProps) {
  const targetRoleDef = ROLE_DEFINITIONS[expectedRole];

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
            {!verifiedSession.dbRoleCode ? (
              <p>
                You are signed in as{" "}
                <strong className="text-forest-950">{verifiedSession.email}</strong>,
                but your account does not have an approved SAMAGNA role assignment yet.
                An administrator must assign your role before you can access{" "}
                <code className="font-mono text-xs">/dashboard/{targetRoleDef.slug}</code>.
              </p>
            ) : (
              <p>
                Your verified role is{" "}
                <strong className="font-mono text-xs text-forest-950">
                  {verifiedSession.dbRoleCode}
                </strong>
                , which is not authorized for{" "}
                <strong className="font-mono text-xs text-forest-950">
                  {expectedRole}
                </strong>
                . Cross-role access is blocked on the server.
              </p>
            )}
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-leaf-100/60 p-3.5 text-xs leading-relaxed text-forest-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-leaf-700" />
            <p>
              Your session was verified via Supabase Auth on the server. Role
              assignments are governed by PostgreSQL{" "}
              <code className="font-mono">iam_user_role_assignments</code>.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {verifiedSession.uiRole && (
              <Link
                href={getDashboardPathForRole(verifiedSession.uiRole)}
                className="rounded-xl bg-forest-900 px-4 py-2.5 text-xs font-semibold text-cream-50 hover:bg-leaf-600"
              >
                Go to My Approved Dashboard
              </Link>
            )}
            <Link
              href="/dashboard/profile"
              className="rounded-xl border border-sage-border bg-cream-50 px-4 py-2.5 text-xs font-semibold text-forest-900 hover:bg-leaf-100"
            >
              View My Profile &amp; Role Status
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-warm-border bg-white px-4 py-2.5 text-xs font-semibold text-earth-700 hover:bg-cream-50"
            >
              Return Home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
