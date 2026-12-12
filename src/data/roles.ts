import type {
  CommunityCategory,
  CommunityId,
  RoleDefinition,
  UserRole,
  VerificationStatus,
} from "@/types/auth";

export const COMMUNITY_CATEGORIES: CommunityCategory[] = [
  {
    id: "forest-collectors",
    title: "Forest Collectors",
    subtitle: "Primary NTFP Gatherers & Harvesters",
    description:
      "Individual and household forest produce gatherers logging harvests, weighments, and settlement status.",
    recommendedRoles: ["COLLECTOR"],
  },
  {
    id: "shg-members",
    title: "SHG Members",
    subtitle: "Self-Help Group Collectives & Field Members",
    description:
      "Active members of Van Dhan and village self-help groups supporting collection aggregation and local trade.",
    recommendedRoles: ["COLLECTOR", "SELLER", "COMMUNITY_REP"],
  },
  {
    id: "shg-business-owners",
    title: "SHG / Business Owners",
    subtitle: "Collective Operators & Enterprise Leads",
    description:
      "Leaders managing collective product inventory, order fulfillment, staff coordination, and revenue reports.",
    recommendedRoles: ["SHG_OPERATOR", "SELLER"],
  },
  {
    id: "community-representatives",
    title: "Community Representatives",
    subtitle: "Cluster Coordinators & Governance Liaisons",
    description:
      "Elected or nominated village representatives coordinating outreach, escalations, and grievance resolution.",
    recommendedRoles: ["COMMUNITY_REP", "GRIEVANCE_OFFICER"],
  },
  {
    id: "collection-procurement",
    title: "Collection and Procurement Teams",
    subtitle: "Intake, Weighment, Quality & Audit Staff",
    description:
      "Field intake staff, quality inspectors, compliance reviewers, auditors, and central supply-chain monitors.",
    recommendedRoles: [
      "COLLECTION_STAFF",
      "QA_INSPECTOR",
      "AUDITOR",
      "COMPLIANCE_OFFICER",
      "CENTRAL_MONITOR",
    ],
  },
  {
    id: "warehouse-logistics",
    title: "Warehouse and Logistics Partners",
    subtitle: "Storage Hubs & Dispatch Transport",
    description:
      "Storage facility managers and transport officers handling batch receipts, inventory, pickups, and deliveries.",
    recommendedRoles: ["WAREHOUSE_MANAGER", "LOGISTICS_OFFICER"],
  },
  {
    id: "buyers-customers",
    title: "Buyers and Customers",
    subtitle: "Ethical Consumers & Bulk Procurement Buyers",
    description:
      "Retail and institutional buyers browsing verified forest produce, placing orders, and viewing provenance.",
    recommendedRoles: ["BUYER"],
  },
];

export const ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  SHG_OPERATOR: {
    role: "SHG_OPERATOR",
    slug: "shg-operator",
    title: "Owner / SHG Operator",
    shortLabel: "SHG Operator",
    description:
      "Manage SHG enterprise overview, products, inventory, orders, sales, earnings, staff, and operational reports.",
    privilegeTier: "operational",
    requiresStrictApproval: true,
    dashboardTitle: "Owner & SHG Operator Workspace",
    dashboardSubtitle:
      "Manage collective inventory, sales orders, commissions, staff rosters, and reports.",
    navItems: [
      { id: "overview", label: "Overview", description: "Enterprise snapshot & active batch status" },
      { id: "products", label: "Products", description: "Catalog of SHG value-added forest goods" },
      { id: "inventory", label: "Inventory", description: "Cluster stock levels & lot availability" },
      { id: "orders", label: "Orders", description: "Incoming retail and bulk buyer orders" },
      { id: "sales", label: "Sales", description: "Fulfilled sales summary & channel breakdown" },
      { id: "earnings", label: "Earnings and commissions", description: "SHG revenue & commission splits" },
      { id: "staff", label: "Staff management", description: "Assigned operators & intake coordinators" },
      { id: "reports", label: "Reports", description: "Downloadable operational & seasonal summaries" },
    ],
  },
  COLLECTOR: {
    role: "COLLECTOR",
    slug: "collector",
    title: "Forest Collector",
    shortLabel: "Collector",
    description:
      "View personal collector profile, harvest records, weighments, payout status, and raise grievances.",
    privilegeTier: "standard",
    requiresStrictApproval: true,
    dashboardTitle: "Collector Personal Workspace",
    dashboardSubtitle:
      "Track your submitted harvests, weighment slips, settlement status, and support requests.",
    navItems: [
      { id: "profile-overview", label: "My profile", description: "Registered gatherer ID & forest zone" },
      { id: "collection-records", label: "Collection records", description: "Recent intake submissions & status" },
      { id: "produce-history", label: "Produce history", description: "Seasonal harvest breakdown by produce" },
      { id: "weighment-records", label: "Weighment records", description: "Verified center scale weight slips" },
      { id: "payment-status", label: "Payment status", description: "Direct settlement & payout progress" },
      { id: "grievances", label: "Grievances", description: "Submit or track collector support cases" },
    ],
  },
  COLLECTION_STAFF: {
    role: "COLLECTION_STAFF",
    slug: "collection-staff",
    title: "Collection Staff",
    shortLabel: "Collection Staff",
    description:
      "Register gatherers at village centers, log intake entries, capture weighments, and track payment status.",
    privilegeTier: "operational",
    requiresStrictApproval: true,
    dashboardTitle: "Collection & Procurement Desk",
    dashboardSubtitle:
      "Onboard village gatherers, record intake weighments, and coordinate settlement verification.",
    navItems: [
      { id: "collector-registration", label: "Collector registration", description: "Register & verify village gatherer profiles" },
      { id: "collection-entry", label: "Collection entry", description: "Log new forest produce intake lots" },
      { id: "weighment", label: "Weighment", description: "Digital scale & moisture intake capture" },
      { id: "collection-history", label: "Collection history", description: "Center-level batch intake archive" },
      { id: "payment-status", label: "Payment status", description: "Settlement readiness & disbursement queue" },
    ],
  },
  QA_INSPECTOR: {
    role: "QA_INSPECTOR",
    slug: "qa-inspector",
    title: "QA Inspector",
    shortLabel: "QA Inspector",
    description:
      "Inspect incoming produce lots for moisture, purity, and grading, log rejections, and publish QA reports.",
    privilegeTier: "operational",
    requiresStrictApproval: true,
    dashboardTitle: "Quality Assurance Inspection Desk",
    dashboardSubtitle:
      "Review pending inspection queues, certify produce grades, and document rejected stock.",
    navItems: [
      { id: "pending-inspections", label: "Pending quality inspections", description: "Lots awaiting moisture & purity check" },
      { id: "inspection-records", label: "Inspection records", description: "Completed lab & visual QA logs" },
      { id: "quality-status", label: "Quality status", description: "Grade A/B/C distribution overview" },
      { id: "rejected-stock", label: "Rejected stock", description: "Non-conforming lots & remediation notes" },
      { id: "reports", label: "Reports", description: "Batch quality compliance certificates" },
    ],
  },
  WAREHOUSE_MANAGER: {
    role: "WAREHOUSE_MANAGER",
    slug: "warehouse-manager",
    title: "Warehouse Manager",
    shortLabel: "Warehouse Manager",
    description:
      "Oversee warehouse stock received, live storage inventory, outgoing dispatches, and storage records.",
    privilegeTier: "operational",
    requiresStrictApproval: true,
    dashboardTitle: "Warehouse & Storage Operations",
    dashboardSubtitle:
      "Manage received lots, storage bay inventory, dispatch releases, and audit logs.",
    navItems: [
      { id: "stock-received", label: "Stock received", description: "Incoming QA-cleared lots at storage hub" },
      { id: "current-inventory", label: "Current inventory", description: "Active bay capacity & batch balances" },
      { id: "stock-dispatched", label: "Stock dispatched", description: "Released orders & outbound manifests" },
      { id: "warehouse-records", label: "Warehouse records", description: "Temperature, humidity & bin logs" },
      { id: "reports", label: "Reports", description: "Inventory reconciliation & shrinkage summaries" },
    ],
  },
  LOGISTICS_OFFICER: {
    role: "LOGISTICS_OFFICER",
    slug: "logistics-officer",
    title: "Logistics Officer",
    shortLabel: "Logistics Officer",
    description:
      "Coordinate assigned transport runs, village hub pickups, live delivery statuses, and route history.",
    privilegeTier: "operational",
    requiresStrictApproval: true,
    dashboardTitle: "Logistics & Transport Coordination",
    dashboardSubtitle:
      "Track assigned routes, cluster pickups, delivery checkpoints, and transit logs.",
    navItems: [
      { id: "assigned-transport", label: "Assigned transport", description: "Scheduled fleet runs & route manifests" },
      { id: "pickup-records", label: "Pickup records", description: "Cluster collection center handover slips" },
      { id: "delivery-status", label: "Delivery status", description: "In-transit milestones & warehouse arrival" },
      { id: "transport-history", label: "Transport history", description: "Completed trips & chain-of-custody logs" },
    ],
  },
  SELLER: {
    role: "SELLER",
    slug: "seller",
    title: "Verified Seller",
    shortLabel: "Seller",
    description:
      "Manage listed forest produce products, marketplace listings, buyer orders, sales, and commissions.",
    privilegeTier: "standard",
    requiresStrictApproval: true,
    dashboardTitle: "Seller & Marketplace Console",
    dashboardSubtitle:
      "Publish approved forest produce listings, fulfill buyer orders, and review commission splits.",
    navItems: [
      { id: "my-products", label: "My products", description: "Approved produce SKUs ready for sale" },
      { id: "listings", label: "Listings", description: "Active storefront pricing & visibility" },
      { id: "orders", label: "Orders", description: "Customer orders awaiting dispatch" },
      { id: "sales", label: "Sales", description: "Completed order volume & buyer channels" },
      { id: "commission-details", label: "Commission details", description: "Platform fees & net seller realization" },
    ],
  },
  BUYER: {
    role: "BUYER",
    slug: "buyer",
    title: "Buyer / Customer",
    shortLabel: "Buyer",
    description:
      "Explore verified forest produce in the marketplace, manage your cart, track orders, and review purchases.",
    privilegeTier: "standard",
    requiresStrictApproval: true,
    dashboardTitle: "Buyer Marketplace & Orders",
    dashboardSubtitle:
      "Browse origin-verified forest produce, manage your demo cart, and track deliveries.",
    navItems: [
      { id: "marketplace", label: "Marketplace", description: "Featured verified forest produce" },
      { id: "browse-products", label: "Browse products", description: "Filter by produce type & SHG origin" },
      { id: "cart", label: "Cart", description: "Review selected demo items before checkout" },
      { id: "orders", label: "Orders", description: "Active order fulfillment tracking" },
      { id: "purchase-history", label: "Purchase history", description: "Past orders & provenance receipts" },
    ],
  },
  AUDITOR: {
    role: "AUDITOR",
    slug: "auditor",
    title: "Independent Auditor",
    shortLabel: "Auditor",
    description:
      "Inspect audit records, financial/batch transaction trails, compliance reports, and anomaly alerts.",
    privilegeTier: "governance",
    requiresStrictApproval: true,
    dashboardTitle: "Audit & Verification Console",
    dashboardSubtitle:
      "Review end-to-end transaction logs, AI anomaly flags, and statutory compliance trails.",
    navItems: [
      { id: "audit-records", label: "Audit records", description: "Sampled batch & ledger audit trails" },
      { id: "transaction-history", label: "Transaction history", description: "Settlement & lot transfer verification" },
      { id: "compliance-reports", label: "Compliance reports", description: "Periodic audit sign-off summaries" },
      { id: "alerts", label: "Alerts", description: "AI-flagged variance & audit exceptions" },
    ],
  },
  COMPLIANCE_OFFICER: {
    role: "COMPLIANCE_OFFICER",
    slug: "compliance-officer",
    title: "Compliance Officer",
    shortLabel: "Compliance Officer",
    description:
      "Manage compliance cases, verify role/entity documentation, work the review queue, and file reports.",
    privilegeTier: "governance",
    requiresStrictApproval: true,
    dashboardTitle: "Compliance & Governance Desk",
    dashboardSubtitle:
      "Evaluate verification cases, resolve review queues, and uphold ethical trade standards.",
    navItems: [
      { id: "compliance-cases", label: "Compliance cases", description: "Active policy & harvest compliance reviews" },
      { id: "verification-records", label: "Verification records", description: "Role & SHG credentialing checks" },
      { id: "review-queue", label: "Review queue", description: "Pending escalations awaiting sign-off" },
      { id: "reports", label: "Reports", description: "Governance & regulatory readiness briefs" },
    ],
  },
  CENTRAL_MONITOR: {
    role: "CENTRAL_MONITOR",
    slug: "central-monitor",
    title: "Central Monitor",
    shortLabel: "Central Monitor",
    description:
      "Monitor ecosystem-wide supply chain health, aggregated collections, stock movement, and alerts.",
    privilegeTier: "governance",
    requiresStrictApproval: true,
    dashboardTitle: "Central Supply-Chain Monitor",
    dashboardSubtitle:
      "Cross-cluster visibility into collections, warehouse stock flows, and operational alerts.",
    navItems: [
      { id: "supply-chain-overview", label: "Supply chain overview", description: "Stage-by-stage cluster pipeline view" },
      { id: "aggregated-collections", label: "Aggregated collection data", description: "Regional produce intake distribution" },
      { id: "stock-movement", label: "Stock movement", description: "Inter-hub transfers & dispatch velocity" },
      { id: "operational-alerts", label: "Operational alerts", description: "Bottlenecks & SLA exception flags" },
    ],
  },
  GRIEVANCE_OFFICER: {
    role: "GRIEVANCE_OFFICER",
    slug: "grievance-officer",
    title: "Grievance Officer",
    shortLabel: "Grievance Officer",
    description:
      "Investigate assigned community grievances, conduct case reviews, track resolution status, and archive history.",
    privilegeTier: "governance",
    requiresStrictApproval: true,
    dashboardTitle: "Grievance Redressal Portal",
    dashboardSubtitle:
      "Review collector and community concerns fairly with transparent resolution tracking.",
    navItems: [
      { id: "assigned-grievances", label: "Assigned grievances", description: "Open community & payout tickets" },
      { id: "case-review", label: "Case review", description: "Evidence notes & mediation logs" },
      { id: "resolution-status", label: "Resolution status", description: "SLA progress & corrective actions" },
      { id: "grievance-history", label: "Grievance history", description: "Resolved cases & feedback records" },
    ],
  },
  COMMUNITY_REP: {
    role: "COMMUNITY_REP",
    slug: "community-rep",
    title: "Community Representative",
    shortLabel: "Community Rep",
    description:
      "Represent cluster collectors, coordinate village outreach, track escalated issues, and review notices.",
    privilegeTier: "operational",
    requiresStrictApproval: true,
    dashboardTitle: "Community Representative Hub",
    dashboardSubtitle:
      "Support village gatherers, monitor cluster readiness, and coordinate community feedback.",
    navItems: [
      { id: "community-overview", label: "Community overview", description: "Cluster participation & center status" },
      { id: "collector-outreach", label: "Collector outreach", description: "Onboarding & seasonal awareness drives" },
      { id: "village-reports", label: "Village reports", description: "Cluster-level intake & welfare summaries" },
      { id: "grievance-escalations", label: "Grievance escalations", description: "Community concerns raised for redressal" },
    ],
  },
};

export const VERIFICATION_STATUS_META: Record<
  VerificationStatus,
  {
    label: string;
    badgeTone: "amber" | "green" | "red" | "blue";
    headline: string;
    description: string;
  }
> = {
  PENDING_APPROVAL: {
    label: "Pending approval",
    badgeTone: "amber",
    headline: "Role Request Submitted — Awaiting Verification",
    description:
      "Your role request has been recorded as pending. Privileged and operational roles require verification by an authorized SAMAGNA administrator or compliance officer before protected dashboard access is granted.",
  },
  APPROVED: {
    label: "Approved",
    badgeTone: "green",
    headline: "Role Verified & Approved",
    description:
      "Your assigned role has passed verification. You may now proceed to your dedicated role-specific dashboard.",
  },
  REJECTED: {
    label: "Rejected",
    badgeTone: "red",
    headline: "Role Request Not Approved",
    description:
      "This role request was declined during verification. Protected dashboard access remains locked. Review the compliance note below or submit an updated community role request.",
  },
  ADDITIONAL_INFO_REQUIRED: {
    label: "Additional information required",
    badgeTone: "blue",
    headline: "Additional Verification Details Requested",
    description:
      "A compliance reviewer requested supporting details (such as SHG cluster letter or center assignment code) before approving access.",
  },
};

export function getCommunityById(
  id: CommunityId | null | undefined,
): CommunityCategory | null {
  if (!id) return null;
  return COMMUNITY_CATEGORIES.find((item) => item.id === id) ?? null;
}

export function getRoleBySlug(slug: string): RoleDefinition | null {
  return (
    Object.values(ROLE_DEFINITIONS).find((role) => role.slug === slug) ?? null
  );
}

export function getDashboardPathForRole(role: UserRole): string {
  return `/dashboard/${ROLE_DEFINITIONS[role].slug}`;
}
