import { getDb } from "@/lib/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseAuthConfigured } from "@/lib/supabase/config";
import { ensureIamUserForSupabaseAuth } from "@/lib/auth/profile-sync";
import {
  resolveCanonicalRoleCode,
  type CanonicalRoleCode,
} from "@/lib/auth/roles";

export type AuthErrorCode =
  | "UNAUTHENTICATED"
  | "ACCOUNT_INACTIVE"
  | "ROLE_REQUIRED"
  | "FORBIDDEN"
  | "SCOPE_DENIED"
  | "NOT_FOUND";

export class AuthError extends Error {
  public readonly statusCode: number;
  public readonly code: AuthErrorCode;

  constructor(statusCode: number, code: AuthErrorCode, message: string) {
    super(message);
    this.name = "AuthError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export type ScopeType =
  | "STATE"
  | "DISTRICT"
  | "BLOCK"
  | "COMMUNITY"
  | "COLLECTION_CENTRE"
  | "WAREHOUSE"
  | "SHG"
  | "SELLER"
  | "ORGANISATION";

export interface AssignmentScopeRecord {
  scopeType: ScopeType;
  scopeEntityId: string;
}

export interface AuthorizedActor {
  supabaseUserId: string;
  iamUserId: string;
  userCode: string;
  email: string;
  fullName: string;
  accountStatus: string;
  canInteractiveLogin: boolean;
  assignmentId: string | null;
  roleId: string | null;
  roleCode: CanonicalRoleCode | null;
  isTechAdminOnly: boolean;
  canApproveFinance: boolean;
  canResolveGrievance: boolean;
  permissions: Set<string>;
  scopes: AssignmentScopeRecord[];
  collectorId: string | null;
  collectorCommunityId: string | null;
  representativeId: string | null;
}

function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && !url.includes("<DB_PASSWORD>") && !url.includes("<REGION>"));
}

/**
 * Resolves the currently authenticated user, their canonical DB role,
 * granted `iam_permissions`, and active `iam_user_assignment_scopes`.
 * Returns `null` if unauthenticated.
 */
export async function getAuthorizedActor(): Promise<AuthorizedActor | null> {
  if (!isSupabaseAuthConfigured() || !isDatabaseConfigured()) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user: supabaseUser },
    error,
  } = await supabase.auth.getUser();

  if (error || !supabaseUser) {
    return null;
  }

  const iamUser = await ensureIamUserForSupabaseAuth(supabaseUser);
  if (!iamUser) {
    return null;
  }

  const db = getDb();
  const now = new Date();

  const [activeAssignment, collector, representative] = await Promise.all([
    db.iamUserRoleAssignment.findFirst({
      where: {
        userId: iamUser.id,
        isActive: true,
        revokedAt: null,
        validFrom: { lte: now },
        OR: [{ validTo: null }, { validTo: { gt: now } }],
      },
      include: {
        role: {
          include: {
            permissions: {
              include: { permission: true },
            },
          },
        },
        scopes: {
          where: {
            isActive: true,
            validFrom: { lte: now },
            OR: [{ validTo: null }, { validTo: { gt: now } }],
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.communityCollector.findUnique({
      where: { userId: iamUser.id },
      select: { id: true, communityId: true },
    }),
    db.communityRepresentative.findUnique({
      where: { userId: iamUser.id },
      select: { id: true },
    }),
  ]);

  const roleIsActive = Boolean(activeAssignment?.role?.isActive);
  const canonicalRole = roleIsActive
    ? resolveCanonicalRoleCode(activeAssignment?.role.roleCode)
    : null;

  const permissions = new Set<string>();
  if (roleIsActive && canonicalRole && activeAssignment?.role.permissions) {
    for (const rp of activeAssignment.role.permissions) {
      permissions.add(rp.permission.permissionCode);
    }
  }

  const scopes: AssignmentScopeRecord[] =
    roleIsActive && canonicalRole && activeAssignment?.scopes
      ? activeAssignment.scopes.map((s) => ({
          scopeType: s.scopeType as ScopeType,
          scopeEntityId: s.scopeEntityId,
        }))
      : [];

  return {
    supabaseUserId: supabaseUser.id,
    iamUserId: iamUser.id,
    userCode: iamUser.userCode,
    email: iamUser.email ?? supabaseUser.email ?? "",
    fullName: iamUser.fullName,
    accountStatus: iamUser.accountStatus,
    canInteractiveLogin: iamUser.canInteractiveLogin,
    assignmentId: roleIsActive ? (activeAssignment?.id ?? null) : null,
    roleId: roleIsActive ? (activeAssignment?.roleId ?? null) : null,
    roleCode: canonicalRole,
    isTechAdminOnly: roleIsActive ? Boolean(activeAssignment?.role.isTechAdminOnly) : false,
    canApproveFinance: roleIsActive ? Boolean(activeAssignment?.role.canApproveFinance) : false,
    canResolveGrievance: roleIsActive
      ? Boolean(activeAssignment?.role.canResolveGrievance)
      : false,
    permissions,
    scopes,
    collectorId: collector?.id ?? null,
    collectorCommunityId: collector?.communityId ?? null,
    representativeId: representative?.id ?? null,
  };
}

/**
 * Verifies authentication and active account status.
 * Throws `AuthError(401 | 403)` if denied.
 */
export async function requireAuthenticatedUser(): Promise<AuthorizedActor> {
  const actor = await getAuthorizedActor();
  if (!actor) {
    throw new AuthError(401, "UNAUTHENTICATED", "Authentication is required.");
  }

  if (actor.accountStatus !== "ACTIVE" || !actor.canInteractiveLogin) {
    throw new AuthError(
      403,
      "ACCOUNT_INACTIVE",
      "Your account is suspended, deactivated, or not permitted to sign in.",
    );
  }

  return actor;
}
