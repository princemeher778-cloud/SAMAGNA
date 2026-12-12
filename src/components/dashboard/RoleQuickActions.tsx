"use client";

import { ArrowRight } from "lucide-react";
import {
  SamagnaIllustration,
  type SamagnaIllustrationName,
} from "@/components/illustrations/SamagnaIllustrations";
import type { UserRole } from "@/types/auth";

export interface RoleQuickActionItem {
  title: string;
  description: string;
  targetNavId: string;
  illustration: SamagnaIllustrationName;
}

const ROLE_ACTIONS_MAP: Record<UserRole, RoleQuickActionItem[]> = {
  COLLECTOR: [
    {
      title: "My Collection Records",
      description: "See the forest produce you have submitted.",
      targetNavId: "collection-records",
      illustration: "collection",
    },
    {
      title: "Check Weight Slips",
      description: "Verify the exact weight recorded at your centre.",
      targetNavId: "weighment-records",
      illustration: "weighing",
    },
    {
      title: "View Payment Status",
      description: "Check which payments are settled or waiting.",
      targetNavId: "payment-status",
      illustration: "payments",
    },
    {
      title: "Report a Problem",
      description: "Raise a question about weights or payments.",
      targetNavId: "grievances",
      illustration: "verification",
    },
  ],
  SHG_OPERATOR: [
    {
      title: "Check Group Stock",
      description: "See how much produce your SHG currently holds.",
      targetNavId: "inventory",
      illustration: "collection",
    },
    {
      title: "View Buyer Orders",
      description: "Check incoming requests from buyers.",
      targetNavId: "orders",
      illustration: "marketplace",
    },
    {
      title: "Earnings & Payouts",
      description: "Review group income and member shares.",
      targetNavId: "earnings",
      illustration: "payments",
    },
  ],
  COLLECTION_STAFF: [
    {
      title: "Daily Intake Queue",
      description: "Review produce brought to the centre today.",
      targetNavId: "intake-queue",
      illustration: "collection",
    },
    {
      title: "Record Scale Weight",
      description: "Check and confirm collector weight slips.",
      targetNavId: "weighment",
      illustration: "weighing",
    },
    {
      title: "Prepare Batches",
      description: "Group weighed lots for quality checking.",
      targetNavId: "batch-prep",
      illustration: "sorting",
    },
  ],
  QA_INSPECTOR: [
    {
      title: "Check Product Quality",
      description: "Inspect moisture, cleanliness, and grade.",
      targetNavId: "inspection-queue",
      illustration: "quality",
    },
    {
      title: "Approve or Hold Batches",
      description: "Mark batches ready for storage or re-drying.",
      targetNavId: "grading-logs",
      illustration: "verification",
    },
  ],
  WAREHOUSE_MANAGER: [
    {
      title: "Incoming Produce",
      description: "Check batches arriving from collection centres.",
      targetNavId: "incoming-lots",
      illustration: "transport",
    },
    {
      title: "Storage & Bins",
      description: "See what is stored in each warehouse section.",
      targetNavId: "storage-bins",
      illustration: "sorting",
    },
  ],
  LOGISTICS_OFFICER: [
    {
      title: "Manage Product Transport",
      description: "Schedule pickups and follow active deliveries.",
      targetNavId: "dispatch-schedule",
      illustration: "transport",
    },
    {
      title: "Track Deliveries",
      description: "Check where each shipment has reached.",
      targetNavId: "route-tracking",
      illustration: "tracking",
    },
  ],
  SELLER: [
    {
      title: "Manage Listings",
      description: "Update available produce lots for buyers.",
      targetNavId: "listings",
      illustration: "marketplace",
    },
    {
      title: "Buyer Enquiries",
      description: "Respond to buyer requests and dispatch orders.",
      targetNavId: "orders",
      illustration: "payments",
    },
  ],
  BUYER: [
    {
      title: "Explore Available Products",
      description: "Browse verified forest produce with origin details.",
      targetNavId: "catalog",
      illustration: "marketplace",
    },
    {
      title: "Check Your Orders",
      description: "Follow your requested items and delivery status.",
      targetNavId: "orders",
      illustration: "tracking",
    },
  ],
  COMMUNITY_REP: [
    {
      title: "Community Approvals",
      description: "Check collector and SHG requests in your area.",
      targetNavId: "cluster-overview",
      illustration: "verification",
    },
    {
      title: "Support & Escalations",
      description: "Help resolve local questions or payment delays.",
      targetNavId: "escalations",
      illustration: "payments",
    },
  ],
  AUDITOR: [
    {
      title: "Audit Records",
      description: "Review batch logs and spot unusual entries.",
      targetNavId: "audit-queue",
      illustration: "quality",
    },
    {
      title: "Check Reports",
      description: "Inspect compliance and settlement summaries.",
      targetNavId: "audit-reports",
      illustration: "verification",
    },
  ],
  COMPLIANCE_OFFICER: [
    {
      title: "User Verification",
      description: "Approve or request details for pending accounts.",
      targetNavId: "verification-queue",
      illustration: "verification",
    },
    {
      title: "Policy & Standards",
      description: "Review quality rules and compliance exceptions.",
      targetNavId: "policy-exceptions",
      illustration: "quality",
    },
  ],
  CENTRAL_MONITOR: [
    {
      title: "Network Overview",
      description: "Watch collections and dispatches across districts.",
      targetNavId: "network-overview",
      illustration: "tracking",
    },
    {
      title: "Flagged Alerts",
      description: "Check AI-powered quality and delay alerts.",
      targetNavId: "anomaly-alerts",
      illustration: "quality",
    },
  ],
  GRIEVANCE_OFFICER: [
    {
      title: "Reported Problems",
      description: "Review collector and SHG issues waiting for action.",
      targetNavId: "open-cases",
      illustration: "verification",
    },
    {
      title: "Resolved Cases",
      description: "Check closed issues and response notes.",
      targetNavId: "resolved-cases",
      illustration: "payments",
    },
  ],
};

interface RoleQuickActionsProps {
  role: UserRole;
  onSelectNavId: (navId: string) => void;
  availableNavIds: string[];
}

export function RoleQuickActions({
  role,
  onSelectNavId,
  availableNavIds,
}: RoleQuickActionsProps) {
  const actions = ROLE_ACTIONS_MAP[role] ?? [];
  if (actions.length === 0) return null;

  return (
    <section aria-label="Quick Actions for Your Role">
      <h2 className="font-ui-heading text-sm font-bold uppercase tracking-[0.1em] text-earth-600">
        Quick Actions
      </h2>
      <div className="mt-2.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {actions.map((action) => {
          const targetId = availableNavIds.includes(action.targetNavId)
            ? action.targetNavId
            : availableNavIds[0] ?? action.targetNavId;

          return (
            <button
              key={action.title}
              type="button"
              onClick={() => onSelectNavId(targetId)}
              className="group flex min-h-[120px] flex-col justify-between rounded-lg border border-warm-border bg-white p-4 text-left transition-colors hover:border-canopy-800 hover:bg-ivory-50"
            >
              <div className="flex items-start gap-3">
                <SamagnaIllustration
                  name={action.illustration}
                  className="h-12 w-12 shrink-0"
                />
                <div>
                  <h3 className="font-ui-heading text-sm font-bold text-forest-950">
                    {action.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-earth-700">
                    {action.description}
                  </p>
                </div>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-canopy-800">
                Open
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
