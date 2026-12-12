"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Info,
  Lock,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Truck,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import { SamagnaLogo } from "@/components/brand/SamagnaLogo";
import { useAuthPreview } from "@/components/auth/AuthPreviewProvider";
import {
  COMMUNITY_CATEGORIES,
  getCommunityById,
  getDashboardPathForRole,
  ROLE_DEFINITIONS,
  VERIFICATION_STATUS_META,
} from "@/data/roles";
import type {
  CommunityId,
  UserRole,
  VerificationStatus,
} from "@/types/auth";

const COMMUNITY_ICONS: Record<CommunityId, typeof Sprout> = {
  "forest-collectors": Sprout,
  "shg-members": Users,
  "shg-business-owners": Building2,
  "community-representatives": UserCheck,
  "collection-procurement": ClipboardCheck,
  "warehouse-logistics": Truck,
  "buyers-customers": ShoppingBag,
};

const ALL_VERIFICATION_STATUSES: VerificationStatus[] = [
  "PENDING_APPROVAL",
  "APPROVED",
  "REJECTED",
  "ADDITIONAL_INFO_REQUIRED",
];

function getStatusBadgeClasses(status: VerificationStatus) {
  switch (status) {
    case "APPROVED":
      return "bg-leaf-100 text-forest-950 ring-1 ring-sage-border";
    case "REJECTED":
      return "bg-red-50 text-red-800 ring-1 ring-red-200";
    case "ADDITIONAL_INFO_REQUIRED":
      return "bg-amber-50 text-amber-900 ring-1 ring-amber-200";
    case "PENDING_APPROVAL":
    default:
      return "bg-cream-100 text-forest-900 ring-1 ring-warm-border";
  }
}

export function OnboardingFlow() {
  const router = useRouter();
  const {
    session,
    isHydrated,
    startPreviewSession,
    selectCommunity,
    requestRole,
    simulateVerification,
    signOut,
  } = useAuthPreview();

  const [stepOverride, setStepOverride] = useState<1 | 2 | 3 | null>(null);
  const [selectedRoleDraft, setSelectedRoleDraft] = useState<UserRole | null>(
    null,
  );
  const [extraInfoDraft, setExtraInfoDraft] = useState("");
  const [extraInfoSent, setExtraInfoSent] = useState(false);

  // Derive active onboarding step cleanly from preview session unless user stepped back
  const derivedStep: 1 | 2 | 3 = !session?.selectedCommunityId
    ? 1
    : !session.requestedRole
      ? 2
      : 3;

  const activeStep = stepOverride ?? derivedStep;
  const activeCommunity = getCommunityById(session?.selectedCommunityId);
  const availableRoles = activeCommunity
    ? activeCommunity.recommendedRoles.map((code) => ROLE_DEFINITIONS[code])
    : [];

  const activeRequestedRole =
    session?.requestedRole ? ROLE_DEFINITIONS[session.requestedRole] : null;
  const currentStatus: VerificationStatus =
    session?.verificationStatus ?? "PENDING_APPROVAL";
  const statusMeta = VERIFICATION_STATUS_META[currentStatus];

  const handleSelectCommunityCard = (communityId: CommunityId) => {
    selectCommunity(communityId);
    setSelectedRoleDraft(null);
    setStepOverride(2);
  };

  const handleSubmitRoleRequest = () => {
    const chosen = selectedRoleDraft ?? session?.requestedRole;
    if (!chosen) return;
    requestRole(chosen);
    setExtraInfoSent(false);
    setStepOverride(3);
  };

  return (
    <div className="min-h-screen bg-cream-50 text-earth-900">
      {/* Top Bar */}
      <header className="border-b border-warm-border bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <SamagnaLogo variant="dark" showSubtitle size="sm" />
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cream-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-forest-800 ring-1 ring-warm-border">
              <Info className="h-3.5 w-3.5 text-leaf-600" />
              Onboarding Preview
            </span>
            {session ? (
              <button
                type="button"
                onClick={() => {
                  signOut();
                  setStepOverride(1);
                }}
                className="rounded-xl border border-warm-border bg-white px-3 py-1.5 text-xs font-semibold text-earth-700 hover:bg-cream-50"
              >
                Reset Preview
              </button>
            ) : (
              <Link
                href="/login"
                className="rounded-xl border border-sage-border bg-cream-50 px-3 py-1.5 text-xs font-semibold text-forest-900 hover:bg-leaf-100"
              >
                Back to Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {/* Session Context Banner */}
        <div className="mb-8 flex flex-col justify-between gap-4 rounded-2xl border border-sage-border bg-white p-5 shadow-xs sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-leaf-700">
              Phase 1 &bull; First-Time Onboarding
            </p>
            <h1 className="mt-1 font-display text-2xl font-semibold text-forest-950 sm:text-3xl">
              Community &amp; Role Verification
            </h1>
            <p className="mt-1 text-sm text-earth-600">
              {isHydrated && session
                ? `Active Preview Member: ${session.fullName} (${session.email})`
                : "Development Preview — select your community and request an authorized SAMAGNA role."}
            </p>
          </div>
          {!session && isHydrated && (
            <button
              type="button"
              onClick={() =>
                startPreviewSession("Aarav Collector", "member.preview@samagna.org")
              }
              className="shrink-0 rounded-xl bg-forest-900 px-4 py-2.5 text-xs font-semibold text-cream-50 hover:bg-leaf-600"
            >
              Initialize Preview User
            </button>
          )}
        </div>

        {/* 3-Step Horizontal Stepper */}
        <ol className="mb-8 grid gap-3 sm:grid-cols-3">
          {[
            { num: 1 as const, label: "Step 1: Community Selection" },
            { num: 2 as const, label: "Step 2: Role Selection" },
            { num: 3 as const, label: "Step 3: Verification Status" },
          ].map((step) => {
            const isCurrent = activeStep === step.num;
            const isDone =
              (step.num === 1 && Boolean(session?.selectedCommunityId)) ||
              (step.num === 2 && Boolean(session?.requestedRole)) ||
              (step.num === 3 && currentStatus === "APPROVED");

            return (
              <li key={step.num}>
                <button
                  type="button"
                  disabled={
                    (step.num === 2 && !session?.selectedCommunityId) ||
                    (step.num === 3 && !session?.requestedRole)
                  }
                  onClick={() => setStepOverride(step.num)}
                  className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition-all disabled:cursor-not-allowed disabled:opacity-55 ${
                    isCurrent
                      ? "border-forest-900 bg-forest-900 text-cream-50 shadow-sm"
                      : isDone
                        ? "border-sage-border bg-leaf-100/70 text-forest-950"
                        : "border-warm-border bg-white text-earth-700"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                      isCurrent
                        ? "bg-leaf-600 text-white"
                        : isDone
                          ? "bg-forest-900 text-cream-50"
                          : "bg-cream-100 text-earth-700"
                    }`}
                  >
                    {step.num}
                  </span>
                  <span className="text-sm font-semibold">{step.label}</span>
                </button>
              </li>
            );
          })}
        </ol>

        {/* STEP 1: COMMUNITY SELECTION */}
        {activeStep === 1 && (
          <section aria-labelledby="step1-heading">
            <div className="mb-5">
              <h2
                id="step1-heading"
                className="font-display text-2xl font-semibold text-forest-950"
              >
                Select Your SAMAGNA Community
              </h2>
              <p className="mt-1 text-sm text-earth-600">
                Choose the community group that best represents your participation
                in the forest produce ecosystem.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {COMMUNITY_CATEGORIES.map((community) => {
                const Icon = COMMUNITY_ICONS[community.id];
                const isSelected = session?.selectedCommunityId === community.id;
                return (
                  <button
                    key={community.id}
                    type="button"
                    onClick={() => handleSelectCommunityCard(community.id)}
                    className={`group flex flex-col justify-between rounded-2xl border p-5 text-left transition-all hover:-translate-y-0.5 hover:shadow-md ${
                      isSelected
                        ? "border-forest-900 bg-leaf-100/60 ring-2 ring-forest-900/20"
                        : "border-warm-border bg-white hover:border-leaf-600/50"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-forest-900 text-cream-50">
                          <Icon className="h-5 w-5" />
                        </span>
                        {isSelected && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-forest-900 px-2.5 py-0.5 text-[11px] font-semibold text-cream-50">
                            <CheckCircle2 className="h-3 w-3" />
                            Selected
                          </span>
                        )}
                      </div>
                      <h3 className="mt-4 font-display text-lg font-semibold text-forest-950">
                        {community.title}
                      </h3>
                      <p className="mt-0.5 text-xs font-semibold text-leaf-700">
                        {community.subtitle}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-earth-600">
                        {community.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-warm-border pt-3 text-xs font-semibold text-forest-900">
                      <span>
                        {community.recommendedRoles.length}{" "}
                        {community.recommendedRoles.length === 1
                          ? "role"
                          : "roles"}{" "}
                        available
                      </span>
                      <ArrowRight className="h-4 w-4 text-leaf-600 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* STEP 2: ROLE SELECTION */}
        {activeStep === 2 && activeCommunity && (
          <section aria-labelledby="step2-heading" className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-leaf-700">
                  Community: {activeCommunity.title}
                </p>
                <h2
                  id="step2-heading"
                  className="mt-1 font-display text-2xl font-semibold text-forest-950"
                >
                  Request Your Role
                </h2>
                <p className="mt-1 text-sm text-earth-600">
                  Select a role relevant to {activeCommunity.title}. Submitting
                  creates a pending verification request—roles are never
                  self-approved.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStepOverride(1)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-warm-border bg-white px-3.5 py-2 text-xs font-semibold text-forest-900 hover:bg-cream-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Change Community
              </button>
            </div>

            {/* Security Guardrail Notice */}
            <div className="rounded-2xl border border-sage-border bg-white p-4 text-xs leading-relaxed text-earth-700">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-forest-800" />
                <p>
                  <strong className="font-semibold text-forest-950">
                    Access Control Policy:
                  </strong>{" "}
                  Requesting a role such as{" "}
                  <code className="font-mono">AUDITOR</code>,{" "}
                  <code className="font-mono">COMPLIANCE_OFFICER</code>,{" "}
                  <code className="font-mono">CENTRAL_MONITOR</code>, or{" "}
                  <code className="font-mono">SHG_OPERATOR</code> places your
                  account in <strong>Pending approval</strong>. Administrative
                  roles like <code className="font-mono">SUPER_ADMIN</code>{" "}
                  cannot be requested or granted from onboarding.
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {availableRoles.map((roleDef) => {
                const chosen =
                  (selectedRoleDraft ?? session?.requestedRole) === roleDef.role;
                return (
                  <button
                    key={roleDef.role}
                    type="button"
                    onClick={() => setSelectedRoleDraft(roleDef.role)}
                    className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-all ${
                      chosen
                        ? "border-forest-900 bg-leaf-100/65 ring-2 ring-forest-900/20"
                        : "border-warm-border bg-white hover:border-leaf-600/50"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-lg bg-forest-900 px-2.5 py-1 font-mono text-[11px] font-semibold text-cream-50">
                          {roleDef.role}
                        </span>
                        <span className="rounded-full bg-cream-100 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-forest-800 ring-1 ring-warm-border">
                          {roleDef.privilegeTier} tier
                        </span>
                      </div>
                      <h3 className="mt-3.5 font-display text-lg font-semibold text-forest-950">
                        {roleDef.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-earth-600">
                        {roleDef.description}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-1.5 border-t border-warm-border pt-3">
                      {roleDef.navItems.slice(0, 4).map((nav) => (
                        <span
                          key={nav.id}
                          className="rounded-md bg-cream-50 px-2 py-0.5 text-[11px] font-medium text-earth-700 ring-1 ring-warm-border"
                        >
                          {nav.label}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={!selectedRoleDraft && !session?.requestedRole}
                onClick={handleSubmitRoleRequest}
                className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-6 py-3 text-sm font-semibold text-cream-50 shadow-sm transition-colors hover:bg-leaf-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Submit Role Request (Pending Verification)
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </section>
        )}

        {/* STEP 3: VERIFICATION STATUS */}
        {activeStep === 3 && activeRequestedRole && (
          <section aria-labelledby="step3-heading" className="space-y-6">
            <div className="rounded-3xl border border-warm-border bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-warm-border pb-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-leaf-700">
                    Role Request Summary
                  </p>
                  <h2
                    id="step3-heading"
                    className="mt-1 font-display text-2xl font-semibold text-forest-950"
                  >
                    {statusMeta.headline}
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-earth-600">
                    {statusMeta.description}
                  </p>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${getStatusBadgeClasses(
                    currentStatus,
                  )}`}
                >
                  {currentStatus === "APPROVED" && (
                    <ShieldCheck className="h-4 w-4 text-leaf-700" />
                  )}
                  {currentStatus === "PENDING_APPROVAL" && (
                    <Clock3 className="h-4 w-4 text-forest-800" />
                  )}
                  {currentStatus === "REJECTED" && (
                    <XCircle className="h-4 w-4 text-red-700" />
                  )}
                  {currentStatus === "ADDITIONAL_INFO_REQUIRED" && (
                    <AlertTriangle className="h-4 w-4 text-amber-700" />
                  )}
                  {statusMeta.label}
                </span>
              </div>

              {/* Request Details */}
              <dl className="mt-5 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-cream-50 p-4">
                  <dt className="text-xs font-medium text-earth-600">
                    Selected Community
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-forest-950">
                    {activeCommunity?.title ?? "Not selected"}
                  </dd>
                </div>
                <div className="rounded-2xl bg-cream-50 p-4">
                  <dt className="text-xs font-medium text-earth-600">
                    Requested Role
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-forest-950">
                    {activeRequestedRole.role} ({activeRequestedRole.title})
                  </dd>
                </div>
                <div className="rounded-2xl bg-cream-50 p-4">
                  <dt className="text-xs font-medium text-earth-600">
                    Protected Dashboard Access
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-forest-950">
                    {currentStatus === "APPROVED"
                      ? "Unlocked (Preview Approved)"
                      : "Locked until approved"}
                  </dd>
                </div>
              </dl>

              {session?.verificationNote && (
                <div className="mt-5 rounded-2xl border border-warm-border bg-cream-50/80 p-4 text-xs leading-relaxed text-earth-800">
                  <strong className="font-semibold text-forest-950">
                    Verification Status Note:
                  </strong>{" "}
                  {session.verificationNote}
                </div>
              )}

              {/* Additional Info Form when status is ADDITIONAL_INFO_REQUIRED */}
              {currentStatus === "ADDITIONAL_INFO_REQUIRED" && (
                <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                  <label
                    htmlFor="extra-verification-info"
                    className="block text-xs font-semibold text-amber-950"
                  >
                    Provide Supporting Verification Reference (Demo)
                  </label>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <input
                      id="extra-verification-info"
                      type="text"
                      value={extraInfoDraft}
                      onChange={(e) => setExtraInfoDraft(e.target.value)}
                      placeholder="e.g. SHG Cluster Letter ID or Center Code"
                      className="flex-1 rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-xs text-forest-950 focus:outline-none focus:ring-2 focus:ring-leaf-500"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!extraInfoDraft.trim()) return;
                        setExtraInfoSent(true);
                        simulateVerification("PENDING_APPROVAL");
                      }}
                      className="rounded-xl bg-forest-900 px-4 py-2 text-xs font-semibold text-cream-50 hover:bg-leaf-600"
                    >
                      Resubmit for Review
                    </button>
                  </div>
                </div>
              )}

              {extraInfoSent && (
                <p className="mt-3 text-xs font-semibold text-leaf-700">
                  Clarification note recorded in preview; status returned to
                  Pending approval.
                </p>
              )}

              {/* Action Footer */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-warm-border pt-5">
                <button
                  type="button"
                  onClick={() => setStepOverride(2)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-warm-border bg-white px-4 py-2.5 text-xs font-semibold text-forest-900 hover:bg-cream-50"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Request Different Role
                </button>

                {currentStatus === "APPROVED" ? (
                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        getDashboardPathForRole(activeRequestedRole.role),
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-5 py-3 text-sm font-semibold text-cream-50 shadow-sm hover:bg-leaf-600"
                  >
                    Enter {activeRequestedRole.shortLabel} Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-xl border border-warm-border bg-cream-100 px-4 py-2.5 text-xs font-semibold text-earth-700">
                    <Lock className="h-3.5 w-3.5" />
                    Dashboard Locked ({statusMeta.label})
                  </span>
                )}
              </div>
            </div>

            {/* Development-Preview Verification State Inspector */}
            <div className="rounded-3xl border border-forest-800/20 bg-forest-950 p-6 text-cream-50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-leaf-200">
                    Development Preview Inspector
                  </p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-white">
                    Test Backend Verification Outcomes
                  </h3>
                </div>
                <span className="rounded-full bg-forest-900 px-3 py-1 font-mono text-[11px] text-leaf-200 ring-1 ring-leaf-200/20">
                  DEV PREVIEW ONLY
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-cream-100/75">
                In production, only authorized Supabase administrators or
                compliance workflows can change verification status. Use these
                preview buttons to test how the SAMAGNA UI handles all four
                verification states before connecting the backend.
              </p>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {ALL_VERIFICATION_STATUSES.map((status) => {
                  const meta = VERIFICATION_STATUS_META[status];
                  const isCurrent = currentStatus === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => simulateVerification(status)}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                        isCurrent
                          ? "border-leaf-500 bg-leaf-600 text-white"
                          : "border-forest-800 bg-forest-900/80 text-cream-100/85 hover:border-leaf-500/50 hover:bg-forest-900"
                      }`}
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
