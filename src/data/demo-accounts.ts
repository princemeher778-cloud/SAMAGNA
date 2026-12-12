import type { CommunityId, UserRole } from "@/types/auth";

export interface DemoAccountPreset {
  role: UserRole;
  roleName: string;
  communityId: CommunityId;
  fullName: string;
  email: string;
  demoPassword: string;
}

/**
 * Preview-only demo identities for exploring role-specific SAMAGNA dashboards.
 * Not connected to Supabase Auth and never valid for production permissions.
 */
export const DEMO_ACCOUNT_PRESETS: DemoAccountPreset[] = [
  {
    role: "SHG_OPERATOR",
    roleName: "Owner / SHG Operator",
    communityId: "shg-business-owners",
    fullName: "Demo SHG Operator",
    email: "demo.owner@samagna.in",
    demoPassword: "SAMAGNA-OWNER-2026",
  },
  {
    role: "COLLECTOR",
    roleName: "Forest Collector",
    communityId: "forest-collectors",
    fullName: "Demo Collector",
    email: "demo.collector@samagna.in",
    demoPassword: "SAMAGNA-COLLECTOR-2026",
  },
  {
    role: "COMMUNITY_REP",
    roleName: "Community Representative",
    communityId: "community-representatives",
    fullName: "Demo Community Rep",
    email: "demo.community@samagna.in",
    demoPassword: "SAMAGNA-COMMUNITY-2026",
  },
  {
    role: "COLLECTION_STAFF",
    roleName: "Collection Staff",
    communityId: "collection-procurement",
    fullName: "Demo Collection Staff",
    email: "demo.collection@samagna.in",
    demoPassword: "SAMAGNA-COLLECTION-2026",
  },
  {
    role: "QA_INSPECTOR",
    roleName: "QA Inspector",
    communityId: "collection-procurement",
    fullName: "Demo QA Inspector",
    email: "demo.quality@samagna.in",
    demoPassword: "SAMAGNA-QUALITY-2026",
  },
  {
    role: "WAREHOUSE_MANAGER",
    roleName: "Warehouse Manager",
    communityId: "warehouse-logistics",
    fullName: "Demo Warehouse Manager",
    email: "demo.warehouse@samagna.in",
    demoPassword: "SAMAGNA-WAREHOUSE-2026",
  },
  {
    role: "LOGISTICS_OFFICER",
    roleName: "Logistics Officer",
    communityId: "warehouse-logistics",
    fullName: "Demo Logistics Officer",
    email: "demo.logistics@samagna.in",
    demoPassword: "SAMAGNA-LOGISTICS-2026",
  },
  {
    role: "SELLER",
    roleName: "Verified Seller",
    communityId: "shg-business-owners",
    fullName: "Demo Seller",
    email: "demo.seller@samagna.in",
    demoPassword: "SAMAGNA-SELLER-2026",
  },
  {
    role: "BUYER",
    roleName: "Buyer / Customer",
    communityId: "buyers-customers",
    fullName: "Demo Buyer",
    email: "demo.buyer@samagna.in",
    demoPassword: "SAMAGNA-BUYER-2026",
  },
  {
    role: "AUDITOR",
    roleName: "Independent Auditor",
    communityId: "collection-procurement",
    fullName: "Demo Auditor",
    email: "demo.auditor@samagna.in",
    demoPassword: "SAMAGNA-AUDITOR-2026",
  },
  {
    role: "COMPLIANCE_OFFICER",
    roleName: "Compliance Officer",
    communityId: "collection-procurement",
    fullName: "Demo Compliance Officer",
    email: "demo.compliance@samagna.in",
    demoPassword: "SAMAGNA-COMPLIANCE-2026",
  },
  {
    role: "CENTRAL_MONITOR",
    roleName: "Central Monitor",
    communityId: "collection-procurement",
    fullName: "Demo Central Monitor",
    email: "demo.monitor@samagna.in",
    demoPassword: "SAMAGNA-MONITOR-2026",
  },
  {
    role: "GRIEVANCE_OFFICER",
    roleName: "Grievance Officer",
    communityId: "community-representatives",
    fullName: "Demo Grievance Officer",
    email: "demo.grievance@samagna.in",
    demoPassword: "SAMAGNA-GRIEVANCE-2026",
  },
];
