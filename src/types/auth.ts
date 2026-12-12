export type CommunityId =
  | "forest-collectors"
  | "shg-members"
  | "shg-business-owners"
  | "community-representatives"
  | "collection-procurement"
  | "warehouse-logistics"
  | "buyers-customers";

export type UserRole =
  | "COLLECTOR"
  | "COMMUNITY_REP"
  | "COLLECTION_STAFF"
  | "QA_INSPECTOR"
  | "SHG_OPERATOR"
  | "LOGISTICS_OFFICER"
  | "WAREHOUSE_MANAGER"
  | "SELLER"
  | "BUYER"
  | "AUDITOR"
  | "COMPLIANCE_OFFICER"
  | "CENTRAL_MONITOR"
  | "GRIEVANCE_OFFICER";

export type VerificationStatus =
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "ADDITIONAL_INFO_REQUIRED";

export type PrivilegeTier = "standard" | "operational" | "governance";

export interface CommunityCategory {
  id: CommunityId;
  title: string;
  subtitle: string;
  description: string;
  recommendedRoles: UserRole[];
}

export interface RoleNavItem {
  id: string;
  label: string;
  description: string;
}

export interface RoleDefinition {
  role: UserRole;
  slug: string;
  title: string;
  shortLabel: string;
  description: string;
  privilegeTier: PrivilegeTier;
  requiresStrictApproval: boolean;
  dashboardTitle: string;
  dashboardSubtitle: string;
  navItems: RoleNavItem[];
}

export interface PreviewUserSession {
  userId: string;
  fullName: string;
  email: string;
  selectedCommunityId: CommunityId | null;
  requestedRole: UserRole | null;
  approvedRole: UserRole | null;
  verificationStatus: VerificationStatus;
  verificationNote: string;
  onboardingCompleted: boolean;
  isDevelopmentPreview: true;
  preferredLanguage: string;
  emailNotifications: boolean;
  smsAlerts: boolean;
}
