"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  KeyRound,
  LogOut,
  ShieldCheck,
  User,
} from "lucide-react";
import { AppDashboardShell } from "@/components/dashboard/AppDashboardShell";
import { useAuthPreview } from "@/components/auth/AuthPreviewProvider";
import { ModeAndLanguageSwitcher } from "@/components/preferences/ModeAndLanguageSwitcher";
import {
  getCommunityById,
  getDashboardPathForRole,
  ROLE_DEFINITIONS,
  VERIFICATION_STATUS_META,
} from "@/data/roles";

export function ProfileSettingsView() {
  const router = useRouter();
  const { session, isHydrated, updateProfileSettings, signOut } =
    useAuthPreview();

  const [fullNameDraft, setFullNameDraft] = useState<string | null>(null);
  const [languageDraft, setLanguageDraft] = useState<string | null>(null);
  const [emailAlertsDraft, setEmailAlertsDraft] = useState<boolean | null>(
    null,
  );
  const [smsAlertsDraft, setSmsAlertsDraft] = useState<boolean | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  if (!isHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-50">
        <p className="text-sm text-earth-700">Loading account profile...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-50 px-4">
        <div className="max-w-md rounded-3xl border border-warm-border bg-white p-8 text-center shadow-sm">
          <h1 className="font-display text-2xl font-semibold text-forest-950">
            No Active Preview Session
          </h1>
          <p className="mt-2 text-sm text-earth-600">
            Sign in or register to view and manage your SAMAGNA profile and
            account settings.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/login"
              className="rounded-xl bg-forest-900 px-5 py-2.5 text-xs font-semibold text-cream-50 hover:bg-leaf-600"
            >
              Go to Sign In
            </Link>
            <Link
              href="/onboarding"
              className="rounded-xl border border-sage-border bg-cream-50 px-5 py-2.5 text-xs font-semibold text-forest-900 hover:bg-leaf-100"
            >
              Start Onboarding
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const effectiveName = fullNameDraft ?? session.fullName;
  const effectiveLanguage = languageDraft ?? session.preferredLanguage;
  const effectiveEmailAlerts = emailAlertsDraft ?? session.emailNotifications;
  const effectiveSmsAlerts = smsAlertsDraft ?? session.smsAlerts;

  const community = getCommunityById(session.selectedCommunityId);
  const requestedRoleDef = session.requestedRole
    ? ROLE_DEFINITIONS[session.requestedRole]
    : null;
  const approvedRoleDef = session.approvedRole
    ? ROLE_DEFINITIONS[session.approvedRole]
    : null;
  const statusMeta = VERIFICATION_STATUS_META[session.verificationStatus];

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateProfileSettings({
      fullName: effectiveName.trim() || session.fullName,
      preferredLanguage: effectiveLanguage,
      emailNotifications: effectiveEmailAlerts,
      smsAlerts: effectiveSmsAlerts,
    });
    setSavedBanner(true);
  };

  return (
    <AppDashboardShell
      role={session.approvedRole}
      activeNavId="account-profile"
      pageTitle="Profile & Account Settings"
      pageSubtitle="Manage your SAMAGNA profile preferences, review role verification status, and manage session access."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Account Form */}
        <form
          onSubmit={handleSave}
          className="space-y-6 rounded-2xl border border-sage-border/70 bg-white p-6 shadow-sm lg:col-span-7"
        >
          <div className="flex items-center gap-3 border-b border-warm-border pb-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-900 text-cream-50">
              <User className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-xl font-semibold text-forest-950">
                Personal Details &amp; Preferences
              </h2>
              <p className="text-xs text-earth-600">
                Changes save locally in Development Preview mode.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="profile-name"
                className="block text-sm font-semibold text-forest-950"
              >
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                value={effectiveName}
                onChange={(e) => {
                  setFullNameDraft(e.target.value);
                  setSavedBanner(false);
                }}
                className="mt-1.5 w-full rounded-xl border border-warm-border bg-cream-50/40 px-4 py-2.5 text-sm text-forest-950 focus:border-leaf-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-leaf-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="block text-sm font-semibold text-forest-950"
              >
                Account email
              </label>
              <input
                id="profile-email"
                type="email"
                value={session.email}
                disabled
                className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-warm-border bg-cream-100 px-4 py-2.5 text-sm text-earth-600"
              />
            </div>

            <div>
              <label
                htmlFor="profile-language"
                className="block text-sm font-semibold text-forest-950"
              >
                Preferred interface language
              </label>
              <select
                id="profile-language"
                value={effectiveLanguage}
                onChange={(e) => {
                  setLanguageDraft(e.target.value);
                  setSavedBanner(false);
                }}
                className="mt-1.5 w-full rounded-xl border border-warm-border bg-cream-50/40 px-4 py-2.5 text-sm text-forest-950 focus:border-leaf-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-leaf-500/20"
              >
                <option value="English">English</option>
                <option value="Odia">Odia (Regional Label Preview)</option>
                <option value="Hindi">Hindi (Regional Label Preview)</option>
              </select>
            </div>

            <div className="rounded-2xl border border-warm-border bg-cream-50 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest-900">
                <Bell className="h-4 w-4 text-leaf-600" />
                Notification Preferences
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-3 text-sm text-earth-800">
                <span>Email updates on role verification &amp; batches</span>
                <input
                  type="checkbox"
                  checked={effectiveEmailAlerts}
                  onChange={(e) => {
                    setEmailAlertsDraft(e.target.checked);
                    setSavedBanner(false);
                  }}
                  className="h-4 w-4 accent-forest-900"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-3 text-sm text-earth-800">
                <span>SMS alerts for weighment &amp; payouts</span>
                <input
                  type="checkbox"
                  checked={effectiveSmsAlerts}
                  onChange={(e) => {
                    setSmsAlertsDraft(e.target.checked);
                    setSavedBanner(false);
                  }}
                  className="h-4 w-4 accent-forest-900"
                />
              </label>
            </div>
          </div>

          {savedBanner && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-sage-border bg-leaf-100/70 px-4 py-3 text-xs font-semibold text-forest-950"
            >
              <CheckCircle2 className="h-4 w-4 text-leaf-700" />
              Preferences updated in your Development Preview session.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-warm-border pt-4">
            <button
              type="submit"
              className="rounded-xl bg-forest-900 px-5 py-2.5 text-sm font-semibold text-cream-50 hover:bg-leaf-600"
            >
              Save Preferences
            </button>
            {approvedRoleDef && (
              <Link
                href={getDashboardPathForRole(approvedRoleDef.role)}
                className="text-xs font-semibold text-leaf-700 hover:text-forest-950"
              >
                Return to {approvedRoleDef.shortLabel} Dashboard &rarr;
              </Link>
            )}
          </div>
        </form>

        {/* Right Role & Security Card */}
        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-2xl border border-sage-border/70 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3 border-b border-warm-border pb-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-leaf-100 text-forest-900 ring-1 ring-sage-border">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-xl font-semibold text-forest-950">
                  Community &amp; Role Verification
                </h2>
                <p className="text-xs text-earth-600">
                  Read-only access state governed by backend verification.
                </p>
              </div>
            </div>

            <dl className="mt-4 space-y-3 text-xs">
              <div className="rounded-xl bg-cream-50 p-3.5">
                <dt className="text-earth-600">Assigned Community</dt>
                <dd className="mt-0.5 text-sm font-semibold text-forest-950">
                  {community?.title ?? "Not selected yet"}
                </dd>
              </div>

              <div className="rounded-xl bg-cream-50 p-3.5">
                <dt className="text-earth-600">Requested Role</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-forest-950">
                  {requestedRoleDef?.role ?? "None"}
                </dd>
              </div>

              <div className="rounded-xl bg-cream-50 p-3.5">
                <dt className="text-earth-600">Verification Status</dt>
                <dd className="mt-0.5 text-sm font-semibold text-forest-950">
                  {statusMeta.label}
                </dd>
              </div>
            </dl>

            <div className="mt-4">
              <Link
                href="/onboarding"
                className="inline-flex w-full items-center justify-center rounded-xl border border-sage-border bg-cream-50 px-4 py-2.5 text-xs font-semibold text-forest-900 hover:bg-leaf-100"
              >
                Review Onboarding &amp; Verification Status
              </Link>
            </div>
          </section>

          <section className="rounded-lg border border-warm-border bg-white p-6">
            <h2 className="font-ui-heading text-base font-bold text-forest-950">
              Interface Mode &amp; Language
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-earth-600">
              Choose Easy Mode or Standard Mode and your preferred language.
              Switching modes does not change your role permissions.
            </p>
            <div className="mt-4">
              <ModeAndLanguageSwitcher showDescriptions />
            </div>
          </section>

          <section className="rounded-2xl border border-warm-border bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-forest-950">
              <KeyRound className="h-4 w-4 text-leaf-600" />
              Security &amp; Session Controls
            </div>
            <p className="mt-2 text-xs leading-relaxed text-earth-600">
              Password changes and multi-factor authentication will connect to
              Supabase Auth once backend integration is enabled.
            </p>
            <button
              type="button"
              onClick={() => {
                signOut();
                router.push("/login");
              }}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800 hover:bg-red-100"
            >
              <LogOut className="h-4 w-4" />
              Sign Out of Development Preview
            </button>
          </section>
        </div>
      </div>
    </AppDashboardShell>
  );
}
