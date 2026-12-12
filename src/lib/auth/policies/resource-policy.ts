import { getDb } from "@/lib/db";
import { AuthError, type AuthorizedActor } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import {
  canAccessCollectionCentre,
  canAccessCommunity,
  hasStateWideScope,
} from "@/lib/auth/scope";

export type ProtectedResourceType =
  | "collection"
  | "role_request"
  | "user_assignment"
  | "audit_log";

export type ResourceAction = "read" | "write" | "approve";

/**
 * Central resource-level authorization policy (IDOR prevention).
 * Always verifies ownership, permission, and geographical/community scope.
 */
export async function requireResourceAccess(
  actor: AuthorizedActor,
  resourceType: ProtectedResourceType,
  resourceId: string,
  action: ResourceAction,
): Promise<void> {
  const db = getDb();

  if (resourceType === "collection") {
    const collection = await db.produceCollection.findUnique({
      where: { id: resourceId },
      select: {
        id: true,
        centreId: true,
        collectorId: true,
        collector: { select: { communityId: true } },
      },
    });
    if (!collection) {
      throw new AuthError(404, "NOT_FOUND", "Collection record not found.");
    }

    if (actor.collectorId && collection.collectorId === actor.collectorId) {
      if (action === "read" && actor.permissions.has(PERMISSIONS.COMMUNITY_COLLECTOR_VIEW_OWN)) {
        return;
      }
      if (action === "write" && actor.permissions.has(PERMISSIONS.COMMUNITY_COLLECTION_SUBMIT)) {
        return;
      }
    }

    const inCentre = await canAccessCollectionCentre(actor, collection.centreId);
    const inCommunity = await canAccessCommunity(
      actor,
      collection.collector.communityId,
    );

    if (!inCentre && !inCommunity) {
      throw new AuthError(
        403,
        "SCOPE_DENIED",
        "You do not have scope access to this collection record.",
      );
    }
    return;
  }

  if (resourceType === "role_request") {
    const reqRecord = await db.iamRoleRequest.findUnique({
      where: { id: resourceId },
      select: {
        id: true,
        userId: true,
        requestedScopeType: true,
        requestedScopeEntityId: true,
      },
    });
    if (!reqRecord) {
      throw new AuthError(404, "NOT_FOUND", "Role request not found.");
    }

    if (action === "read" && reqRecord.userId === actor.iamUserId) {
      return;
    }

    if (!actor.permissions.has(PERMISSIONS.IAM_USERS_MANAGE)) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to manage role requests.",
      );
    }

    if (action === "approve" && reqRecord.userId === actor.iamUserId) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "Users cannot approve or reject their own role requests.",
      );
    }

    if (hasStateWideScope(actor) || actor.roleCode === "SUPER_ADMIN") {
      return;
    }

    if (
      reqRecord.requestedScopeType === "COMMUNITY" &&
      reqRecord.requestedScopeEntityId
    ) {
      const allowed = await canAccessCommunity(
        actor,
        reqRecord.requestedScopeEntityId,
      );
      if (allowed) return;
    }

    throw new AuthError(
      403,
      "SCOPE_DENIED",
      "You do not have scope authority over this role request.",
    );
  }

  if (resourceType === "user_assignment") {
    if (!actor.permissions.has(PERMISSIONS.IAM_USERS_MANAGE)) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to manage user assignments.",
      );
    }
    return;
  }

  if (resourceType === "audit_log") {
    if (!actor.permissions.has(PERMISSIONS.AUDIT_LOGS_READ)) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to view audit logs.",
      );
    }
    if (action !== "read") {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "Audit logs are append-only and cannot be modified or deleted.",
      );
    }
  }
}
