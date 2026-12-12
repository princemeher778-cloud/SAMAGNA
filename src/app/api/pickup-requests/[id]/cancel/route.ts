import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError } from "@/lib/auth/require-permission";
import { canAccessCollectionCentre } from "@/lib/auth/scope";
import {
  assertValidPickupTransition,
  CANCELLABLE_PICKUP_STATUSES,
  type PickupStatus,
} from "@/lib/produce/pickup-state-machine";
import { cancelPickupRequestSchema } from "@/lib/produce/validation";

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

    const parsed = cancelPickupRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Cancellation reason required." },
        { status: 400 },
      );
    }

    const db = getDb();
    const existing = await db.producePickupRequest.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Pickup request not found." }, { status: 404 });
    }

    const isOwner = Boolean(actor.collectorId && existing.collectorId === actor.collectorId);
    const isCentreStaff =
      actor.permissions.has(PERMISSIONS.PRODUCE_WEIGHMENT_RECORD) &&
      (await canAccessCollectionCentre(actor, existing.centreId));

    if (!isOwner && !isCentreStaff) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You are not authorized to cancel this pickup request.",
      );
    }

    if (!CANCELLABLE_PICKUP_STATUSES.includes(existing.status as PickupStatus)) {
      return NextResponse.json(
        { error: `Cannot cancel pickup request in ${existing.status} status.` },
        { status: 409 },
      );
    }

    assertValidPickupTransition(existing.status, "CANCELLED");
    const now = new Date();

    const updated = await db.$transaction(async (tx) => {
      const claim = await tx.producePickupRequest.updateMany({
        where: { id, status: existing.status },
        data: {
          status: "CANCELLED",
          cancelledAt: now,
          cancelledByUserId: actor.iamUserId,
          cancellationReason: parsed.data.reason,
        },
      });
      if (claim.count !== 1) return null;

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "COLLECTOR",
          portalCode: "COMMUNITY",
          actionType: "PICKUP_REQUEST_CANCELLED",
          entityType: "produce_pickup_requests",
          entityId: existing.id,
          previousState: { status: existing.status },
          newState: { status: "CANCELLED", reason: parsed.data.reason },
        },
        tx,
      );

      return tx.producePickupRequest.findUnique({ where: { id } });
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Pickup request status changed concurrently." },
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
