"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Loader2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { SamagnaLogo } from "@/components/brand/SamagnaLogo";
import { getDashboardPathForRole } from "@/data/roles";
import { mapDbRoleToUiRole } from "@/lib/auth/roles";

interface OnboardingFlowProps {
  userEmail: string;
  userName: string;
}

interface RoleOption {
  id: string;
  roleCode: string;
  displayName: string;
  description: string | null;
  registrationMode: string;
}

interface CommunityOption {
  id: string;
  communityCode: string;
  villageNameEn: string;
  gramPanchayat: string;
}

interface DistrictOption {
  id: string;
  districtCode: string;
  nameEn: string;
}

interface RoleRequestItem {
  id: string;
  requestCode: string;
  status: string;
  requestedScopeType: string;
  justification: string;
  rejectionReason: string | null;
  createdAt: string;
  requestedRole: {
    roleCode: string;
    displayName: string;
  };
}

function getStatusBadge(status: string) {
  switch (status) {
    case "APPROVED":
      return {
        label: "Approved",
        classes: "bg-leaf-100 text-forest-950 ring-1 ring-sage-border",
        Icon: CheckCircle2,
      };
    case "REJECTED":
      return {
        label: "Rejected",
        classes: "bg-red-50 text-red-800 ring-1 ring-red-200",
        Icon: XCircle,
      };
    default:
      return {
        label: "Pending Review",
        classes: "bg-cream-100 text-forest-900 ring-1 ring-warm-border",
        Icon: Clock3,
      };
  }
}

export function OnboardingFlow({ userEmail, userName }: OnboardingFlowProps) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [communities, setCommunities] = useState<CommunityOption[]>([]);
  const [districts, setDistricts] = useState<DistrictOption[]>([]);
  const [requests, setRequests] = useState<RoleRequestItem[]>([]);
  const [currentRoleCode, setCurrentRoleCode] = useState<string | null>(null);

  const [selectedRole, setSelectedRole] = useState("");
  const [scopeType, setScopeType] = useState<"COMMUNITY" | "DISTRICT">("COMMUNITY");
  const [scopeEntityId, setScopeEntityId] = useState("");
  const [organisationName, setOrganisationName] = useState("");
  const [justification, setJustification] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const fetchOnboardingData = useCallback(async () => {
    try {
      const res = await fetch("/api/onboarding/request-role");
      const data = await res.json();
      if (!res.ok) {
        setLoadError(data.error ?? "Unable to load onboarding options.");
        return;
      }
      setLoadError(null);
      setRoles(data.roles ?? []);
      setCommunities(data.communities ?? []);
      setDistricts(data.districts ?? []);
      setRequests(data.requests ?? []);
      setCurrentRoleCode(data.currentRoleCode ?? null);
      if (data.roles?.length && !selectedRole) {
        setSelectedRole(data.roles[0].roleCode);
      }
    } catch {
      setLoadError("Network error while loading onboarding details.");
    } finally {
      setLoading(false);
    }
  }, [selectedRole]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const res = await fetch("/api/onboarding/request-role");
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setLoadError(data.error ?? "Unable to load onboarding options.");
        } else {
          setLoadError(null);
          setRoles(data.roles ?? []);
          setCommunities(data.communities ?? []);
          setDistricts(data.districts ?? []);
          setRequests(data.requests ?? []);
          setCurrentRoleCode(data.currentRoleCode ?? null);
          if (data.roles?.length) {
            setSelectedRole((prev) => prev || data.roles[0].roleCode);
          }
        }
      } catch {
        if (active) setLoadError("Network error while loading onboarding details.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/onboarding/request-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestedRole: selectedRole,
          scopeType,
          scopeEntityId: scopeEntityId || null,
          organisationName: organisationName.trim() || undefined,
          justification: justification.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setSubmitError(data.error ?? "Could not submit role request.");
        return;
      }
      setSubmitSuccess(
        `Request ${data.request.requestCode} submitted and is pending administrator review.`,
      );
      setJustification("");
      await fetchOnboardingData();
    } catch {
      setSubmitError("Network error while submitting request.");
    } finally {
      setSubmitting(false);
    }
  };

  const approvedUiRole = mapDbRoleToUiRole(currentRoleCode);

  return (
    <div className="min-h-screen bg-cream-50">
      <header className="border-b border-warm-border bg-white px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <SamagnaLogo variant="dark" showSubtitle size="sm" />
          <div className="flex items-center gap-3 text-xs">
            <span className="hidden text-earth-700 sm:inline">{userEmail}</span>
            <Link
              href="/dashboard/profile"
              className="rounded-xl border border-sage-border bg-cream-50 px-3.5 py-2 font-semibold text-forest-900 hover:bg-leaf-100"
            >
              My Profile
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <div className="mb-6">
          <Link
            href="/dashboard/profile"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-leaf-700 hover:text-forest-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Profile Settings
          </Link>
          <h1 className="mt-3 font-display text-3xl font-semibold text-forest-950">
            Community &amp; Role Verification
          </h1>
          <p className="mt-1 text-sm text-earth-600">
            Signed in as <strong className="text-forest-950">{userName}</strong>.
            Submit a role request below; an authorized administrator will verify
            your community scope before granting portal access.
          </p>
        </div>

        {currentRoleCode && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sage-border bg-leaf-100/70 p-4 text-sm text-forest-950">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-leaf-700" />
              <span>
                Active verified role:{" "}
                <strong className="font-mono">{currentRoleCode}</strong>
              </span>
            </div>
            {approvedUiRole && (
              <Link
                href={getDashboardPathForRole(approvedUiRole)}
                className="rounded-xl bg-forest-900 px-4 py-2 text-xs font-semibold text-cream-50 hover:bg-leaf-600"
              >
                Open My Dashboard
              </Link>
            )}
          </div>
        )}

        {loading ? (
          <div className="flex items-center gap-2 rounded-2xl border border-warm-border bg-white p-8 text-sm text-earth-700">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading role &amp; community options...
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            {loadError}
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleSubmit}
              className="space-y-4 rounded-2xl border border-warm-border bg-white p-6 shadow-xs lg:col-span-7"
            >
              <h2 className="font-display text-xl font-semibold text-forest-950">
                Request a SAMAGNA Role
              </h2>

              <div>
                <label
                  htmlFor="req-role"
                  className="block text-xs font-semibold uppercase tracking-wider text-forest-900"
                >
                  Requested Role
                </label>
                <select
                  id="req-role"
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-warm-border bg-cream-50/40 px-3.5 py-2.5 text-sm text-forest-950 focus:border-leaf-600 focus:bg-white focus:outline-none"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.roleCode}>
                      {r.displayName} ({r.roleCode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="req-scope-type"
                    className="block text-xs font-semibold uppercase tracking-wider text-forest-900"
                  >
                    Scope Level
                  </label>
                  <select
                    id="req-scope-type"
                    value={scopeType}
                    onChange={(e) => {
                      setScopeType(e.target.value === "DISTRICT" ? "DISTRICT" : "COMMUNITY");
                      setScopeEntityId("");
                    }}
                    className="mt-1.5 w-full rounded-xl border border-warm-border bg-cream-50/40 px-3.5 py-2.5 text-sm text-forest-950 focus:border-leaf-600 focus:bg-white focus:outline-none"
                  >
                    <option value="COMMUNITY">Village / Community</option>
                    <option value="DISTRICT">District</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="req-scope-entity"
                    className="block text-xs font-semibold uppercase tracking-wider text-forest-900"
                  >
                    {scopeType === "DISTRICT" ? "District" : "Community"}
                  </label>
                  <select
                    id="req-scope-entity"
                    value={scopeEntityId}
                    onChange={(e) => setScopeEntityId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-warm-border bg-cream-50/40 px-3.5 py-2.5 text-sm text-forest-950 focus:border-leaf-600 focus:bg-white focus:outline-none"
                  >
                    <option value="">Select {scopeType.toLowerCase()} (optional)</option>
                    {scopeType === "COMMUNITY"
                      ? communities.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.villageNameEn} ({c.communityCode})
                          </option>
                        ))
                      : districts.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.nameEn} ({d.districtCode})
                          </option>
                        ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="req-org"
                  className="block text-xs font-semibold uppercase tracking-wider text-forest-900"
                >
                  SHG / Centre / Organisation Name (optional)
                </label>
                <input
                  id="req-org"
                  type="text"
                  value={organisationName}
                  onChange={(e) => setOrganisationName(e.target.value)}
                  placeholder="e.g. Kandhamal Van Dhan Vikas Kendra"
                  className="mt-1.5 w-full rounded-xl border border-warm-border bg-cream-50/40 px-3.5 py-2.5 text-sm text-forest-950 focus:border-leaf-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="req-justification"
                  className="block text-xs font-semibold uppercase tracking-wider text-forest-900"
                >
                  Verification Details / Justification
                </label>
                <textarea
                  id="req-justification"
                  required
                  rows={3}
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  placeholder="Describe your village, SHG, or collection centre responsibilities..."
                  className="mt-1.5 w-full rounded-xl border border-warm-border bg-cream-50/40 px-3.5 py-2.5 text-sm text-forest-950 focus:border-leaf-600 focus:bg-white focus:outline-none"
                />
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {submitError}
                </div>
              )}

              {submitSuccess && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-sage-border bg-leaf-100/70 p-3 text-xs font-medium text-forest-950"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-leaf-700" />
                  {submitSuccess}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-5 py-3 text-sm font-semibold text-cream-50 hover:bg-leaf-600 disabled:opacity-70"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Submitting Request...
                  </>
                ) : (
                  "Submit Role Request for Review"
                )}
              </button>
            </form>

            <section className="rounded-2xl border border-warm-border bg-white p-6 shadow-xs lg:col-span-5">
              <h2 className="font-display text-xl font-semibold text-forest-950">
                Your Role Requests
              </h2>
              <p className="mt-1 text-xs text-earth-600">
                Server-persisted verification history.
              </p>

              {requests.length === 0 ? (
                <p className="mt-6 rounded-xl border border-warm-border bg-cream-50 p-4 text-xs text-earth-600">
                  No role requests submitted yet.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {requests.map((req) => {
                    const badge = getStatusBadge(req.status);
                    const Icon = badge.Icon;
                    return (
                      <li
                        key={req.id}
                        className="rounded-xl border border-warm-border bg-cream-50/60 p-4 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-forest-950">
                            {req.requestCode}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${badge.classes}`}
                          >
                            <Icon className="h-3 w-3" />
                            {badge.label}
                          </span>
                        </div>
                        <p className="mt-1.5 font-semibold text-forest-900">
                          {req.requestedRole.displayName} ({req.requestedRole.roleCode})
                        </p>
                        <p className="mt-1 text-earth-700">{req.justification}</p>
                        {req.rejectionReason && (
                          <p className="mt-2 rounded-lg bg-red-50 p-2 text-red-800">
                            Rejection reason: {req.rejectionReason}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
