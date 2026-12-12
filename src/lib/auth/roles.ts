import type { UserRole } from "@/types/auth";

export const CANONICAL_HUMAN_ROLES = [
  "COLLECTOR",
  "SHG_FACILITATOR",
  "COLLECTION_MANAGER",
  "QUALITY_INSPECTOR",
  "LOGISTICS_OPERATOR",
  "WAREHOUSE_MANAGER",
  "FINANCE_INITIATOR",
  "FINANCE_APPROVER",
  "SUPERVISOR_ADMIN",
  "SUPER_ADMIN",
  "AUDIT_REVIEWER",
  "GRIEVANCE_OFFICER",
  "MARKETPLACE_SELLER",
  "MARKETPLACE_BUYER",
] as const;

export const CANONICAL_SERVICE_ROLES = ["AI_AUDIT_ENGINE"] as const;

export type CanonicalRoleCode =
  | (typeof CANONICAL_HUMAN_ROLES)[number]
  | (typeof CANONICAL_SERVICE_ROLES)[number];

export type RoleLevel = "community" | "operational" | "governance" | "service";

export interface CanonicalRoleMeta {
  code: CanonicalRoleCode;
  level: RoleLevel;
  uiRole: UserRole | null;
  registrationMode:
    | "OPEN_SELF_REGISTRATION"
    | "VERIFIED_SELF_REGISTRATION"
    | "ADMIN_PROVISIONED_ONLY"
    | "SERVICE_IDENTITY_ONLY";
  requiresStrictApproval: boolean;
  isSystemRole: boolean;
}

export const CANONICAL_ROLE_REGISTRY: Record<CanonicalRoleCode, CanonicalRoleMeta> = {
  COLLECTOR: {
    code: "COLLECTOR",
    level: "community",
    uiRole: "COLLECTOR",
    registrationMode: "OPEN_SELF_REGISTRATION",
    requiresStrictApproval: true,
    isSystemRole: false,
  },
  SHG_FACILITATOR: {
    code: "SHG_FACILITATOR",
    level: "community",
    uiRole: "COMMUNITY_REP",
    registrationMode: "VERIFIED_SELF_REGISTRATION",
    requiresStrictApproval: true,
    isSystemRole: false,
  },
  COLLECTION_MANAGER: {
    code: "COLLECTION_MANAGER",
    level: "operational",
    uiRole: "COLLECTION_STAFF",
    registrationMode: "ADMIN_PROVISIONED_ONLY",
    requiresStrictApproval: true,
    isSystemRole: false,
  },
  QUALITY_INSPECTOR: {
    code: "QUALITY_INSPECTOR",
    level: "operational",
    uiRole: "QA_INSPECTOR",
    registrationMode: "ADMIN_PROVISIONED_ONLY",
    requiresStrictApproval: true,
    isSystemRole: false,
  },
  LOGISTICS_OPERATOR: {
    code: "LOGISTICS_OPERATOR",
    level: "operational",
    uiRole: "LOGISTICS_OFFICER",
    registrationMode: "ADMIN_PROVISIONED_ONLY",
    requiresStrictApproval: true,
    isSystemRole: false,
  },
  WAREHOUSE_MANAGER: {
    code: "WAREHOUSE_MANAGER",
    level: "operational",
    uiRole: "WAREHOUSE_MANAGER",
    registrationMode: "ADMIN_PROVISIONED_ONLY",
    requiresStrictApproval: true,
    isSystemRole: false,
  },
  FINANCE_INITIATOR: {
    code: "FINANCE_INITIATOR",
    level: "operational",
    uiRole: null,
    registrationMode: "ADMIN_PROVISIONED_ONLY",
    requiresStrictApproval: true,
    isSystemRole: false,
  },
  FINANCE_APPROVER: {
    code: "FINANCE_APPROVER",
    level: "governance",
    uiRole: null,
    registrationMode: "ADMIN_PROVISIONED_ONLY",
    requiresStrictApproval: true,
    isSystemRole: true,
  },
  SUPERVISOR_ADMIN: {
    code: "SUPERVISOR_ADMIN",
    level: "governance",
    uiRole: "COMPLIANCE_OFFICER",
    registrationMode: "ADMIN_PROVISIONED_ONLY",
    requiresStrictApproval: true,
    isSystemRole: true,
  },
  SUPER_ADMIN: {
    code: "SUPER_ADMIN",
    level: "governance",
    uiRole: "CENTRAL_MONITOR",
    registrationMode: "ADMIN_PROVISIONED_ONLY",
    requiresStrictApproval: true,
    isSystemRole: true,
  },
  AUDIT_REVIEWER: {
    code: "AUDIT_REVIEWER",
    level: "governance",
    uiRole: "AUDITOR",
    registrationMode: "ADMIN_PROVISIONED_ONLY",
    requiresStrictApproval: true,
    isSystemRole: true,
  },
  GRIEVANCE_OFFICER: {
    code: "GRIEVANCE_OFFICER",
    level: "governance",
    uiRole: "GRIEVANCE_OFFICER",
    registrationMode: "ADMIN_PROVISIONED_ONLY",
    requiresStrictApproval: true,
    isSystemRole: true,
  },
  MARKETPLACE_SELLER: {
    code: "MARKETPLACE_SELLER",
    level: "community",
    uiRole: "SELLER",
    registrationMode: "VERIFIED_SELF_REGISTRATION",
    requiresStrictApproval: true,
    isSystemRole: false,
  },
  MARKETPLACE_BUYER: {
    code: "MARKETPLACE_BUYER",
    level: "community",
    uiRole: "BUYER",
    registrationMode: "OPEN_SELF_REGISTRATION",
    requiresStrictApproval: false,
    isSystemRole: false,
  },
  AI_AUDIT_ENGINE: {
    code: "AI_AUDIT_ENGINE",
    level: "service",
    uiRole: null,
    registrationMode: "SERVICE_IDENTITY_ONLY",
    requiresStrictApproval: true,
    isSystemRole: true,
  },
};

/**
 * Maps canonical database `iam_roles.role_code` values (migration 0012)
 * to existing frontend `UserRole` dashboard slugs.
 */
export const DB_ROLE_TO_UI_ROLE: Record<string, UserRole> = {
  COLLECTOR: "COLLECTOR",
  SHG_FACILITATOR: "COMMUNITY_REP",
  COLLECTION_MANAGER: "COLLECTION_STAFF",
  QUALITY_INSPECTOR: "QA_INSPECTOR",
  LOGISTICS_OPERATOR: "LOGISTICS_OFFICER",
  WAREHOUSE_MANAGER: "WAREHOUSE_MANAGER",
  MARKETPLACE_SELLER: "SELLER",
  MARKETPLACE_BUYER: "BUYER",
  AUDIT_REVIEWER: "AUDITOR",
  SUPERVISOR_ADMIN: "COMPLIANCE_OFFICER",
  SUPER_ADMIN: "CENTRAL_MONITOR",
  GRIEVANCE_OFFICER: "GRIEVANCE_OFFICER",
};

/**
 * Maps frontend `UserRole` identifiers to canonical database `iam_roles.role_code`.
 */
export const UI_ROLE_TO_DB_ROLE: Record<UserRole, CanonicalRoleCode> = {
  COLLECTOR: "COLLECTOR",
  COMMUNITY_REP: "SHG_FACILITATOR",
  SHG_OPERATOR: "SHG_FACILITATOR",
  COLLECTION_STAFF: "COLLECTION_MANAGER",
  QA_INSPECTOR: "QUALITY_INSPECTOR",
  LOGISTICS_OFFICER: "LOGISTICS_OPERATOR",
  WAREHOUSE_MANAGER: "WAREHOUSE_MANAGER",
  SELLER: "MARKETPLACE_SELLER",
  BUYER: "MARKETPLACE_BUYER",
  AUDITOR: "AUDIT_REVIEWER",
  COMPLIANCE_OFFICER: "SUPERVISOR_ADMIN",
  CENTRAL_MONITOR: "SUPER_ADMIN",
  GRIEVANCE_OFFICER: "GRIEVANCE_OFFICER",
};

export function resolveCanonicalRoleCode(
  input: string | null | undefined,
): CanonicalRoleCode | null {
  if (!input) return null;
  const upper = input.trim().toUpperCase();
  if (upper in CANONICAL_ROLE_REGISTRY) {
    return upper as CanonicalRoleCode;
  }
  if (upper in UI_ROLE_TO_DB_ROLE) {
    return UI_ROLE_TO_DB_ROLE[upper as UserRole];
  }
  return null;
}

export function mapDbRoleToUiRole(dbRoleCode: string | null | undefined): UserRole | null {
  if (!dbRoleCode) return null;
  return DB_ROLE_TO_UI_ROLE[dbRoleCode.toUpperCase()] ?? null;
}

export function isDbRoleAuthorizedForUiRole(
  dbRoleCode: string | null | undefined,
  expectedUiRole: UserRole,
): boolean {
  if (!dbRoleCode) return false;
  const upper = dbRoleCode.toUpperCase();
  if (upper === expectedUiRole) return true;
  if (
    upper === "SHG_FACILITATOR" &&
    (expectedUiRole === "COMMUNITY_REP" || expectedUiRole === "SHG_OPERATOR")
  ) {
    return true;
  }
  return DB_ROLE_TO_UI_ROLE[upper] === expectedUiRole;
}

export function isServiceRole(roleCode: CanonicalRoleCode): boolean {
  return CANONICAL_ROLE_REGISTRY[roleCode].level === "service";
}
