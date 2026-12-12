"use client";

import { useState } from "react";
import {
  AlertCircle,
  Info,
  Plus,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { AppDashboardShell } from "@/components/dashboard/AppDashboardShell";
import { AdminGovernancePanel } from "@/components/dashboard/AdminGovernancePanel";
import { Phase3AFieldWorkspace } from "@/components/dashboard/Phase3AFieldWorkspace";
import { Phase3CWarehouseWorkspace } from "@/components/dashboard/Phase3CWarehouseWorkspace";
import { Phase3DCommerceWorkspace } from "@/components/dashboard/Phase3DCommerceWorkspace";
import { Phase3EReportsAndGrievancesWorkspace } from "@/components/dashboard/Phase3EReportsAndGrievancesWorkspace";
import { Phase4QualityWorkspace } from "@/components/dashboard/Phase4QualityWorkspace";
import { Phase4FinanceWorkspace } from "@/components/dashboard/Phase4FinanceWorkspace";
import { Phase4LogisticsWorkspace } from "@/components/dashboard/Phase4LogisticsWorkspace";
import { RoleQuickActions } from "@/components/dashboard/RoleQuickActions";
import { useAuthPreview } from "@/components/auth/AuthPreviewProvider";
import { ModeAndLanguageSwitcher } from "@/components/preferences/ModeAndLanguageSwitcher";
import { ROLE_DASHBOARD_DATASETS } from "@/data/role-dashboards";
import { getCommunityById, ROLE_DEFINITIONS } from "@/data/roles";
import type { UserRole } from "@/types/auth";

interface RoleDashboardWorkspaceProps {
  role: UserRole;
}

interface DemoCartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
}

const INITIAL_BUYER_CART: DemoCartItem[] = [
  { id: "honey", name: "Wild Forest Honey (500g)", price: 340, qty: 1 },
  { id: "tamarind", name: "Natural Forest Tamarind (1kg)", price: 145, qty: 2 },
];

export function RoleDashboardWorkspace({ role }: RoleDashboardWorkspaceProps) {
  const { session } = useAuthPreview();
  const roleDef = ROLE_DEFINITIONS[role];
  const dataset = ROLE_DASHBOARD_DATASETS[role];
  const community = getCommunityById(session?.selectedCommunityId);

  const [activeNavId, setActiveNavId] = useState<string>(
    roleDef.navItems[0]?.id ?? "overview",
  );
  const [buyerCart, setBuyerCart] = useState<DemoCartItem[]>(INITIAL_BUYER_CART);
  const [grievanceDraft, setGrievanceDraft] = useState("");
  const [grievanceSubmittedNote, setGrievanceSubmittedNote] = useState(false);

  const activeSection =
    dataset.sections[activeNavId] ??
    Object.values(dataset.sections)[0];

  const cartTotal = buyerCart.reduce(
    (sum, item) => sum + item.price * item.qty,
    0,
  );

  return (
    <AppDashboardShell
      role={role}
      activeNavId={activeNavId}
      onSelectNavId={setActiveNavId}
      pageTitle={roleDef.dashboardTitle}
      pageSubtitle={roleDef.dashboardSubtitle}
    >
      <div className="space-y-6">
        {(role === "CENTRAL_MONITOR" || role === "COMPLIANCE_OFFICER") && (
          <AdminGovernancePanel />
        )}

        {(role === "COLLECTOR" ||
          role === "COMMUNITY_REP" ||
          role === "SHG_OPERATOR" ||
          role === "COLLECTION_STAFF") && <Phase3AFieldWorkspace role={role} />}

        {(role === "WAREHOUSE_MANAGER" ||
          role === "COMPLIANCE_OFFICER" ||
          role === "CENTRAL_MONITOR" ||
          role === "COLLECTION_STAFF" ||
          role === "AUDITOR") && <Phase3CWarehouseWorkspace role={role} />}

        {(role === "BUYER" ||
          role === "SELLER" ||
          role === "WAREHOUSE_MANAGER" ||
          role === "COMPLIANCE_OFFICER" ||
          role === "CENTRAL_MONITOR") && <Phase3DCommerceWorkspace role={role} />}

        {/* Role Personalized Landing Banner */}
        <section className="rounded-lg border border-forest-950/15 bg-forest-950 p-6 text-ivory-50 sm:p-7">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-leaf-600/35 px-3 py-1 font-mono text-[11px] font-semibold text-leaf-200 ring-1 ring-leaf-200/20">
                  {roleDef.role}
                </span>
                <span className="rounded-full bg-forest-950/70 px-3 py-1 text-[11px] font-semibold text-cream-100/85">
                  {community?.title ?? "Verified Community"}
                </span>
                <span className="rounded-full bg-amber-500/20 px-3 py-1 text-[11px] font-semibold text-amber-100">
                  Development Preview &bull; Demo Data
                </span>
              </div>
              <h2 className="mt-3 font-display text-2xl font-semibold text-white">
                {dataset.landingSummaryTitle}
              </h2>
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-cream-100/80">
                {dataset.landingSummaryText}
              </p>
            </div>

            <div className="flex flex-col items-start gap-3 lg:items-end">
              <ModeAndLanguageSwitcher compact />
              <div className="rounded-md border border-white/10 bg-forest-950/70 px-4 py-3 text-xs">
                <p className="font-semibold text-leaf-200">Active Section</p>
                <p className="mt-0.5 font-display text-base font-semibold text-white">
                  {activeSection.heading}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Role-Specific Picture-Supported Quick Actions */}
        <RoleQuickActions
          role={role}
          onSelectNavId={setActiveNavId}
          availableNavIds={roleDef.navItems.map((item) => item.id)}
        />

        {/* Role-Specific Demo KPI Cards */}
        <section aria-label="Role Key Metrics">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {dataset.kpis.map((kpi) => (
              <article
                key={kpi.label}
                className="rounded-lg border border-warm-border bg-white p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium text-earth-600">
                    {kpi.label}
                  </p>
                  <span className="rounded-md bg-cream-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-leaf-700 ring-1 ring-warm-border">
                    DEMO
                  </span>
                </div>
                <p className="mt-2 font-display text-2xl font-semibold text-forest-950">
                  {kpi.value}
                </p>
                <p className="mt-1 text-xs text-earth-600">{kpi.note}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Quick Role Module Pills */}
        <div className="flex flex-wrap gap-2">
          {roleDef.navItems.map((nav) => {
            const active = activeNavId === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveNavId(nav.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-forest-900 text-cream-50 shadow-xs"
                    : "border border-warm-border bg-white text-forest-900 hover:bg-leaf-100/70"
                }`}
              >
                {nav.label}
              </button>
            );
          })}
        </div>

        {/* Active Role-Specific Workspace Table/Cards */}
        <section className="rounded-lg border border-warm-border bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-warm-border pb-4">
            <div>
              <h3 className="font-display text-xl font-semibold text-forest-950">
                {activeSection.heading}
              </h3>
              <p className="mt-1 text-sm text-earth-600">
                {activeSection.subheading}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cream-100 px-3 py-1 text-[11px] font-semibold text-forest-800 ring-1 ring-warm-border">
              <Info className="h-3.5 w-3.5 text-leaf-600" />
              Demo Data
            </span>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-warm-border bg-cream-50 text-xs font-semibold uppercase tracking-wider text-earth-600">
                  {activeSection.columns.map((col) => (
                    <th key={col} className="px-4 py-3">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-warm-border/70">
                {activeSection.rows.map((row, rowIdx) => (
                  <tr key={rowIdx} className="hover:bg-cream-50/50">
                    {row.map((cell, cellIdx) => (
                      <td
                        key={cellIdx}
                        className={`px-4 py-3.5 text-xs sm:text-sm ${
                          cellIdx === 0
                            ? "font-semibold text-forest-950"
                            : "text-earth-700"
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {activeSection.calloutText && (
            <div className="mt-5 rounded-2xl border border-sage-border bg-leaf-100/60 p-4 text-xs leading-relaxed text-forest-950">
              <strong className="font-semibold">
                {activeSection.calloutTitle}:
              </strong>{" "}
              {activeSection.calloutText}
            </div>
          )}

          {/* Role-Tailored Interactive Module: Buyer Demo Cart */}
          {role === "BUYER" && activeNavId === "cart" && (
            <div className="mt-6 rounded-2xl border border-warm-border bg-cream-50 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4 text-leaf-700" />
                  <h4 className="font-display text-base font-semibold text-forest-950">
                    Interactive Demo Cart
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setBuyerCart((prev) => [
                      ...prev,
                      {
                        id: `turmeric-${prev.length}`,
                        name: "Wild Turmeric Powder (250g)",
                        price: 160,
                        qty: 1,
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-xl bg-forest-900 px-3 py-1.5 text-xs font-semibold text-cream-50 hover:bg-leaf-600"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Sample Turmeric
                </button>
              </div>

              <div className="mt-4 space-y-2">
                {buyerCart.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-warm-border bg-white px-4 py-2.5 text-xs"
                  >
                    <span className="font-semibold text-forest-950">
                      {item.name} &times; {item.qty}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-semibold text-forest-900">
                        ₹{item.price * item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setBuyerCart((prev) =>
                            prev.filter((entry) => entry.id !== item.id),
                          )
                        }
                        aria-label={`Remove ${item.name}`}
                        className="text-red-700 hover:text-red-900"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-warm-border pt-3 text-sm font-semibold text-forest-950">
                <span>Demo Subtotal</span>
                <span className="font-mono">₹{cartTotal} (Preview Only)</span>
              </div>
            </div>
          )}

          {/* Role-Tailored Interactive Module: Collector Grievance Draft */}
          {role === "COLLECTOR" && activeNavId === "grievances" && (
            <div className="mt-6 rounded-2xl border border-warm-border bg-cream-50 p-5">
              <label
                htmlFor="collector-grievance-note"
                className="block text-xs font-semibold uppercase tracking-wider text-forest-900"
              >
                Draft Support / Grievance Query (Preview Only)
              </label>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input
                  id="collector-grievance-note"
                  type="text"
                  value={grievanceDraft}
                  onChange={(e) => {
                    setGrievanceDraft(e.target.value);
                    setGrievanceSubmittedNote(false);
                  }}
                  placeholder="Describe a weighment or settlement question..."
                  className="flex-1 rounded-xl border border-warm-border bg-white px-3.5 py-2 text-xs text-forest-950 focus:outline-none focus:ring-2 focus:ring-leaf-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!grievanceDraft.trim()) return;
                    setGrievanceSubmittedNote(true);
                    setGrievanceDraft("");
                  }}
                  className="rounded-xl bg-forest-900 px-4 py-2 text-xs font-semibold text-cream-50 hover:bg-leaf-600"
                >
                  Preview Submit
                </button>
              </div>
              {grievanceSubmittedNote && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-leaf-700">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Preview recorded locally. Live grievance routing will connect
                  to Supabase in backend integration.
                </p>
              )}
            </div>
          )}
        </section>

        {new Set<string>([
          "QA_INSPECTOR",
          "QUALITY_INSPECTOR",
          "SUPERVISOR_ADMIN",
          "SUPER_ADMIN",
          "CENTRAL_MONITOR",
        ]).has(role) && <Phase4QualityWorkspace role={role} />}

        {new Set<string>([
          "FINANCE_INITIATOR",
          "FINANCE_APPROVER",
          "COLLECTOR",
          "SUPERVISOR_ADMIN",
          "SUPER_ADMIN",
          "CENTRAL_MONITOR",
          "COMPLIANCE_OFFICER",
        ]).has(role) && <Phase4FinanceWorkspace role={role} />}

        {new Set<string>([
          "LOGISTICS_OFFICER",
          "LOGISTICS_OPERATOR",
          "WAREHOUSE_MANAGER",
          "COLLECTION_MANAGER",
          "SUPERVISOR_ADMIN",
          "SUPER_ADMIN",
          "CENTRAL_MONITOR",
        ]).has(role) && <Phase4LogisticsWorkspace role={role} />}

        <Phase3EReportsAndGrievancesWorkspace role={role} />
      </div>
    </AppDashboardShell>
  );
}
