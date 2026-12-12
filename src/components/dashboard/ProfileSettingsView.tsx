"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  LogOut,
  ShieldCheck,
  User,
} from "lucide-react";
import { AppDashboardShell } from "@/components/dashboard/AppDashboardShell";
import { ModeAndLanguageSwitcher } from "@/components/preferences/ModeAndLanguageSwitcher";
import { getDashboardPathForRole, ROLE_DEFINITIONS } from "@/data/roles";
import type { VerifiedAppUser } from "@/lib/auth/profile-sync";

interface ProfileSettingsViewProps {
  initialUser: VerifiedAppUser;
}

export function ProfileSettingsView({ initialUser }: ProfileSettingsViewProps) {
  const router = useRouter();
  const [user, setUser] = useState<VerifiedAppUser>(initialUser);
  const [fullName, setFullName] = useState(initialUser.fullName);
  const [fullNameLocal, setFullNameLocal] = useState(initialUser.fullNameLocal ?? "");
  const [phoneE164, setPhoneE164] = useState(initialUser.phoneE164 ?? "");
  const [preferredLocale, setPreferredLocale] = useState<"en" | "or">(
    initialUser.preferredLocale,
  );
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const approvedRoleDef = user.uiRole ? ROLE_DEFINITIONS[user.uiRole] : null;

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavedBanner(false);
    setErrorMessage(null);
    setSaving(true);

    try {
      const response = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          fullNameLocal: fullNameLocal.trim() || null,
          phoneE164: phoneE164.trim() || null,
          preferredLocale,
        }),
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        error?: string;
        user?: VerifiedAppUser;
      };
      if (!response.ok || !payload.ok || !payload.user) {
        setErrorMessage(payload.error ?? "Unable to save profile changes.");
        return;
      }
      setUser(payload.user);
      setSavedBanner(true);
      router.refresh();
    } catch {
      setErrorMessage("Network error while updating profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <AppDashboardShell
      role={user.uiRole}
      activeNavId="account-profile"
      pageTitle="Profile & Account Settings"
      pageSubtitle="Manage your SAMAGNA profile details, review server-verified role status, and manage session access."
    >
      <div className="grid gap-6 lg:grid-cols-12">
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
                {user.userCode
                  ? `Member Code: ${user.userCode}`
                  : "Authenticated via Supabase Auth"}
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
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setSavedBanner(false);
                }}
                className="mt-1.5 w-full rounded-xl border border-warm-border bg-cream-50/40 px-4 py-2.5 text-sm text-forest-950 focus:border-leaf-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-leaf-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="profile-name-local"
                className="block text-sm font-semibold text-forest-950"
              >
                Local name (Odia / Regional, optional)
              </label>
              <input
                id="profile-name-local"
                type="text"
                value={fullNameLocal}
                onChange={(e) => {
                  setFullNameLocal(e.target.value);
                  setSavedBanner(false);
                }}
                className="mt-1.5 w-full rounded-xl border border-warm-border bg-cream-50/40 px-4 py-2.5 text-sm text-forest-950 focus:border-leaf-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-leaf-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="block text-sm font-semibold text-forest-950"
              >
                Phone number (optional)
              </label>
              <input
                id="profile-phone"
                type="tel"
                placeholder="+919876543210"
                value={phoneE164}
                onChange={(e) => {
                  setPhoneE164(e.target.value);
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
                value={user.email}
                disabled
                className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-warm-border bg-cream-100 px-4 py-2.5 text-sm text-earth-600"
              />
            </div>

            <div>
              <label
                htmlFor="profile-language"
                className="block text-sm font-semibold text-forest-950"
              >
                Preferred account language
              </label>
              <select
                id="profile-language"
                value={preferredLocale}
                onChange={(e) => {
                  setPreferredLocale(e.target.value === "or" ? "or" : "en");
                  setSavedBanner(false);
                }}
                className="mt-1.5 w-full rounded-xl border border-warm-border bg-cream-50/40 px-4 py-2.5 text-sm text-forest-950 focus:border-leaf-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-leaf-500/20"
              >
                <option value="en">English (en)</option>
                <option value="or">Odia (or)</option>
              </select>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
              {errorMessage}
            </div>
          )}

          {savedBanner && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-sage-border bg-leaf-100/70 px-4 py-3 text-xs font-semibold text-forest-950"
            >
              <CheckCircle2 className="h-4 w-4 text-leaf-700" />
              Profile changes saved to PostgreSQL.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-warm-border pt-4">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-forest-900 px-5 py-2.5 text-sm font-semibold text-cream-50 hover:bg-leaf-600 disabled:opacity-70"
            >
              {saving ? "Saving..." : "Save Profile"}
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

        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-2xl border border-sage-border/70 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3 border-b border-warm-border pb-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-leaf-100 text-forest-900 ring-1 ring-sage-border">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-xl font-semibold text-forest-950">
                  Server-Verified Role Status
                </h2>
                <p className="text-xs text-earth-600">
                  Read-only access state governed by PostgreSQL IAM assignments.
                </p>
              </div>
            </div>

            <dl className="mt-4 space-y-3 text-xs">
              <div className="rounded-xl bg-cream-50 p-3.5">
                <dt className="text-earth-600">Email Verification</dt>
                <dd className="mt-0.5 text-sm font-semibold text-forest-950">
                  {user.emailVerified ? "Verified" : "Pending Email Verification"}
                </dd>
              </div>

              <div className="rounded-xl bg-cream-50 p-3.5">
                <dt className="text-earth-600">Assigned Database Role</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-forest-950">
                  {user.dbRoleCode ?? "None (Pending Administrator Assignment)"}
                </dd>
              </div>

              <div className="rounded-xl bg-cream-50 p-3.5">
                <dt className="text-earth-600">Account Status</dt>
                <dd className="mt-0.5 text-sm font-semibold text-forest-950">
                  {user.accountStatus}
                </dd>
              </div>
            </dl>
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
              Your session is managed by Supabase Auth HTTP cookies. Signing out
              revokes your session across protected routes.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Link
                href="/reset-password"
                className="inline-flex w-full items-center justify-center rounded-xl border border-sage-border bg-cream-50 px-4 py-2.5 text-xs font-semibold text-forest-900 hover:bg-leaf-100"
              >
                Change Password
              </Link>
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleSignOut}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-70"
              >
                <LogOut className="h-4 w-4" />
                {loggingOut ? "Signing Out..." : "Sign Out"}
              </button>
            </div>
          </section>
        </div>
      </div>
    </AppDashboardShell>
  );
}
