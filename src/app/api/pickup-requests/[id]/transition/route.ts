import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError } from "@/lib/auth/require-permission";
import {
  canAccessCollectionCentre,
  canAccessCommunity,
  hasStateWideScope,
} from "@/lib/auth/scope";
import {
  assertValidPickupTransition,
  type PickupStatus,
} from "@/lib/produce/pickup-state-machine";
import { pickupTransitionSchema } from "@/lib/produce/validation";

const ACTION_TO_STATUS: Record<string, PickupStatus> = {
  ACKNOWLEDGE: "ACKNOWLEDGED",
  SCHEDULE: "SCHEDULED",
  ASSIGN_STAFF: "PICKUP_ASSIGNED",
  MARK_COLLECTED: "COLLECTED",
  MARK_WEIGHMENT_PENDING: "WEIGHMENT_PENDING",
};

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requireAuthenticatedUser();
    const { id } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const parsed = pickupTransitionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid transition payload." },
        { status: 400 },
      );
    }

    const targetStatus = ACTION_TO_STATUS[parsed.data.action];
    const db = getDb();
    const existing = await db.producePickupRequest.findUnique({ where: { id } });

    if (!existing) {
      return NextResponse.json({ error: "Pickup request not found." }, { status: 404 });
    }

    const isGlobal =
      hasStateWideScope(actor) || actor.roleCode === "SUPER_ADMIN";

    if (parsed.data.action === "ACKNOWLEDGE") {
      const canAssist =
        actor.permissions.has(PERMISSIONS.COMMUNITY_REPRESENTATIVE_ASSIST) &&
        (await canAccessCommunity(actor, existing.communityId));
      const canManageCentre =
        actor.permissions.has(PERMISSIONS.PRODUCE_WEIGHMENT_RECORD) &&
        (await canAccessCollectionCentre(actor, existing.centreId));

      if (!isGlobal && !canAssist && !canManageCentre) {
        throw new AuthError(
          403,
          "FORBIDDEN",
          "You are not authorized to acknowledge this pickup request.",
        );
      }
    } else {
      const canManageCentre =
        actor.permissions.has(PERMISSIONS.PRODUCE_WEIGHMENT_RECORD) &&
        (await canAccessCollectionCentre(actor, existing.centreId));

      if (!isGlobal && !canManageCentre) {
        throw new AuthError(
          403,
          "FORBIDDEN",
          "Only authorized collection centre staff can schedule or advance pickups.",
        );
      }
    }

    assertValidPickupTransition(existing.status, targetStatus);
    const now = new Date();

    const updated = await db.$transaction(async (tx) => {
      const claim = await tx.producePickupRequest.updateMany({
        where: { id, status: existing.status },
        data: {
          status: targetStatus,
          ...(parsed.data.scheduledFor
            ? { scheduledFor: new Date(parsed.data.scheduledFor) }
            : {}),
          ...(parsed.data.assignedStaffUserId
            ? { assignedStaffUserId: parsed.data.assignedStaffUserId }
            : {}),
          ...(targetStatus === "COLLECTED" ? { arrivedAt: now } : {}),
        },
      });
      if (claim.count !== 1) return null;

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "COLLECTION_MANAGER",
          portalCode: "OPERATIONS",
          actionType: `PICKUP_REQUEST_${targetStatus}`,
          entityType: "produce_pickup_requests",
          entityId: existing.id,
          previousState: { status: existing.status },
          newState: {
            status: targetStatus,
            scheduledFor: parsed.data.scheduledFor ?? null,
            assignedStaffUserId: parsed.data.assignedStaffUserId ?? null,
            notes: parsed.data.notes ?? null,
          },
        },
        tx,
      );

      return tx.producePickupRequest.findUnique({ where: { id } });
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Pickup request was updated concurrently." },
        { status: 409 },
      );
    }

    return NextResponse.json({
      ok: true,
      request: {
        ...updated,
        requestedQuantityGrams: Number(updated.requestedQuantityGrams),
      },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
