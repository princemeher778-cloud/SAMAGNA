import type { UserRole } from "@/types/auth";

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
export const UI_ROLE_TO_DB_ROLE: Record<UserRole, string> = {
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
  if (upper === "SHG_FACILITATOR" && (expectedUiRole === "COMMUNITY_REP" || expectedUiRole === "SHG_OPERATOR")) {
    return true;
  }
  return DB_ROLE_TO_UI_ROLE[upper] === expectedUiRole;
}
