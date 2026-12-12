import { getDb } from "@/lib/db";
import {
  AuthError,
  type AuthorizedActor,
  type ScopeType,
} from "@/lib/auth/authorization";

export function hasStateWideScope(actor: AuthorizedActor): boolean {
  return actor.scopes.some((s) => s.scopeType === "STATE");
}

export function getScopeIds(actor: AuthorizedActor, scopeType: ScopeType): string[] {
  return actor.scopes
    .filter((s) => s.scopeType === scopeType)
    .map((s) => s.scopeEntityId);
}

/**
 * Checks whether an actor is authorized to access a given District.
 */
export function canAccessDistrict(
  actor: AuthorizedActor,
  districtId: string,
): boolean {
  if (hasStateWideScope(actor)) return true;
  return actor.scopes.some(
    (s) => s.scopeType === "DISTRICT" && s.scopeEntityId === districtId,
  );
}

export function requireDistrictAccess(
  actor: AuthorizedActor,
  districtId: string,
): void {
  if (!canAccessDistrict(actor, districtId)) {
    throw new AuthError(
      403,
      "SCOPE_DENIED",
      "You are not authorized to access records in this district.",
    );
  }
}

/**
 * Checks whether an actor is authorized to access a given Community,
 * considering STATE, direct COMMUNITY, parent BLOCK/DISTRICT scopes,
 * or the actor's own collector community.
 */
export async function canAccessCommunity(
  actor: AuthorizedActor,
  communityId: string,
): Promise<boolean> {
  if (hasStateWideScope(actor)) return true;
  if (actor.collectorCommunityId === communityId) return true;
  if (
    actor.scopes.some(
      (s) => s.scopeType === "COMMUNITY" && s.scopeEntityId === communityId,
    )
  ) {
    return true;
  }

  const blockIds = getScopeIds(actor, "BLOCK");
  const districtIds = getScopeIds(actor, "DISTRICT");
  if (blockIds.length === 0 && districtIds.length === 0) {
    return false;
  }

  const db = getDb();
  const community = await db.geoCommunity.findUnique({
    where: { id: communityId },
    select: {
      id: true,
      blockId: true,
      block: { select: { districtId: true } },
    },
  });

  if (!community) return false;
  if (blockIds.includes(community.blockId)) return true;
  if (districtIds.includes(community.block.districtId)) return true;
  return false;
}

export async function requireCommunityAccess(
  actor: AuthorizedActor,
  communityId: string,
): Promise<void> {
  const allowed = await canAccessCommunity(actor, communityId);
  if (!allowed) {
    throw new AuthError(
      403,
      "SCOPE_DENIED",
      "You are not authorized to access records for this community.",
    );
  }
}

/**
 * Checks whether an actor is authorized to access a given Collection Centre.
 */
export async function canAccessCollectionCentre(
  actor: AuthorizedActor,
  centreId: string,
): Promise<boolean> {
  if (hasStateWideScope(actor)) return true;
  if (
    actor.scopes.some(
      (s) => s.scopeType === "COLLECTION_CENTRE" && s.scopeEntityId === centreId,
    )
  ) {
    return true;
  }

  const db = getDb();
  const centre = await db.geoCollectionCentre.findUnique({
    where: { id: centreId },
    select: {
      id: true,
      communityId: true,
      blockId: true,
      block: { select: { districtId: true } },
    },
  });

  if (!centre) return false;
  if (
    centre.communityId &&
    actor.scopes.some(
      (s) => s.scopeType === "COMMUNITY" && s.scopeEntityId === centre.communityId,
    )
  ) {
    return true;
  }
  if (
    actor.scopes.some(
      (s) => s.scopeType === "BLOCK" && s.scopeEntityId === centre.blockId,
    )
  ) {
    return true;
  }
  if (
    actor.scopes.some(
      (s) => s.scopeType === "DISTRICT" && s.scopeEntityId === centre.block.districtId,
    )
  ) {
    return true;
  }
  return false;
}

export async function requireCollectionCentreAccess(
  actor: AuthorizedActor,
  centreId: string,
): Promise<void> {
  const allowed = await canAccessCollectionCentre(actor, centreId);
  if (!allowed) {
    throw new AuthError(
      403,
      "SCOPE_DENIED",
      "You are not authorized to access records for this collection centre.",
    );
  }
}

export async function canAccessWarehouse(
  actor: AuthorizedActor,
  warehouseId: string,
): Promise<boolean> {
  if (hasStateWideScope(actor) || actor.roleCode === "SUPER_ADMIN") return true;
  if (
    actor.scopes.some(
      (s) => s.scopeType === "WAREHOUSE" && s.scopeEntityId === warehouseId,
    )
  ) {
    return true;
  }

  const districtIds = getScopeIds(actor, "DISTRICT");
  if (districtIds.length === 0) return false;

  const db = getDb();
  const wh = await db.geoWarehouse.findUnique({
    where: { id: warehouseId },
    select: { districtId: true },
  });
  if (!wh) return false;
  return districtIds.includes(wh.districtId);
}

export async function requireWarehouseAccess(
  actor: AuthorizedActor,
  warehouseId: string,
): Promise<void> {
  const allowed = await canAccessWarehouse(actor, warehouseId);
  if (!allowed) {
    throw new AuthError(
      403,
      "SCOPE_DENIED",
      "You are not authorized to access this warehouse.",
    );
  }
}

/**
 * Validates that a reviewer approving/rejecting a role request has scope authority
 * over the requested scope.
 */
export async function canReviewerManageTargetScope(
  reviewer: AuthorizedActor,
  scopeType: ScopeType,
  scopeEntityId: string | null,
): Promise<boolean> {
  if (hasStateWideScope(reviewer) || reviewer.roleCode === "SUPER_ADMIN") {
    return true;
  }
  if (!scopeEntityId) {
    return false;
  }
  if (scopeType === "COMMUNITY") {
    return canAccessCommunity(reviewer, scopeEntityId);
  }
  if (scopeType === "DISTRICT") {
    return canAccessDistrict(reviewer, scopeEntityId);
  }
  if (scopeType === "COLLECTION_CENTRE") {
    return canAccessCollectionCentre(reviewer, scopeEntityId);
  }
  return reviewer.scopes.some(
    (s) => s.scopeType === scopeType && s.scopeEntityId === scopeEntityId,
  );
}
