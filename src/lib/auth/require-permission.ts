import { NextResponse } from "next/server";
import {
  AuthError,
  requireAuthenticatedUser,
  type AuthorizedActor,
} from "@/lib/auth/authorization";
import type { PermissionCode } from "@/lib/auth/permissions";
import type { CanonicalRoleCode } from "@/lib/auth/roles";

export async function requirePermission(
  permissionCode: PermissionCode,
): Promise<AuthorizedActor> {
  const actor = await requireAuthenticatedUser();
  if (!actor.roleCode) {
    throw new AuthError(
      403,
      "ROLE_REQUIRED",
      "An active verified role assignment is required.",
    );
  }
  if (!actor.permissions.has(permissionCode)) {
    throw new AuthError(
      403,
      "FORBIDDEN",
      `Missing required permission: ${permissionCode}.`,
    );
  }
  return actor;
}

export async function requireRole(
  allowedRoles: CanonicalRoleCode | CanonicalRoleCode[],
): Promise<AuthorizedActor> {
  const actor = await requireAuthenticatedUser();
  const allowed = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  if (!actor.roleCode || !allowed.includes(actor.roleCode)) {
    throw new AuthError(
      403,
      "FORBIDDEN",
      "Your assigned role is not authorized for this operation.",
    );
  }
  return actor;
}

export function handleAuthError(error: unknown): NextResponse {
  if (error instanceof AuthError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.statusCode },
    );
  }
  return NextResponse.json(
    { error: "An unexpected server error occurred." },
    { status: 500 },
  );
}
