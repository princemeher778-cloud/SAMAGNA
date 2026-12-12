import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { handleAuthError } from "@/lib/auth/require-permission";
import { getScopeIds, hasStateWideScope } from "@/lib/auth/scope";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { getDb } from "@/lib/db";
import type { CanonicalRoleCode } from "@/lib/auth/roles";
import {
  resolveNextShipmentStatus,
  shipmentEventSchema,
} from "@/lib/logistics/validation";

const EVENT_WRITE_ROLES: readonly CanonicalRoleCode[] = [
  "LOGISTICS_OPERATOR",
  "WAREHOUSE_MANAGER",
  "SUPERVISOR_ADMIN",
  "SUPER_ADMIN",
];

const uuidSchema = z.string().uuid();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requireAuthenticatedUser();
    if (!actor.roleCode || !EVENT_WRITE_ROLES.includes(actor.roleCode)) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to update shipment tracking or custody.",
      );
    }

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: "Invalid shipment ID." }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    const parsed = shipmentEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid tracking event payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const db = getDb();
    const shipment = await db.logisticsShipment.findUnique({
      where: { id },
      select: {
        id: true,
        shipmentCode: true,
        originCentreId: true,
        originWarehouseId: true,
        destinationWarehouseId: true,
        status: true,
      },
    });

    if (!shipment) {
      return NextResponse.json({ error: "Shipment not found." }, { status: 404 });
    }

    const isGlobal =
      hasStateWideScope(actor) || actor.roleCode === "SUPER_ADMIN";
    const centreIds = getScopeIds(actor, "COLLECTION_CENTRE");
    const warehouseIds = getScopeIds(actor, "WAREHOUSE");
    const inScope =
      isGlobal ||
      (shipment.originCentreId && centreIds.includes(shipment.originCentreId)) ||
      (shipment.originWarehouseId &&
        warehouseIds.includes(shipment.originWarehouseId)) ||
      (shipment.destinationWarehouseId &&
        warehouseIds.includes(shipment.destinationWarehouseId));

    if (!inScope) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have scope access to update this shipment.",
      );
    }

    const { eventType, locationLabel, notes, custodyTransfer } = parsed.data;
    const transition = resolveNextShipmentStatus(shipment.status, eventType);
    if (!transition.valid) {
      return NextResponse.json(
        {
          error: `Invalid shipment transition from ${shipment.status} via ${eventType}.`,
        },
        { status: 409 },
      );
    }

    if (custodyTransfer && custodyTransfer.toUserId === actor.iamUserId) {
      return NextResponse.json(
        { error: "Custody transfer recipient must be a different user." },
        { status: 400 },
      );
    }

    const now = new Date();
    const updated = await db.$transaction(async (tx) => {
      if (transition.nextStatus !== shipment.status) {
        await tx.logisticsShipment.update({
          where: { id: shipment.id },
          data: {
            status: transition.nextStatus,
            dispatchedAt:
              transition.nextStatus === "DISPATCHED" ? now : undefined,
            deliveredAt:
              transition.nextStatus === "DELIVERED" ||
              transition.nextStatus === "DELIVERED_DISCREPANCY"
                ? now
                : undefined,
            receivedByUserId:
              transition.nextStatus === "DELIVERED" ||
              transition.nextStatus === "DELIVERED_DISCREPANCY"
                ? actor.iamUserId
                : undefined,
          },
        });
      }

      const event = await tx.logisticsTrackingEvent.create({
        data: {
          shipmentId: shipment.id,
          recordedByUserId: actor.iamUserId,
          eventType,
          locationLabel,
          notes: notes ?? null,
        },
        select: {
          id: true,
          eventType: true,
          locationLabel: true,
          occurredAt: true,
        },
      });

      if (custodyTransfer) {
        await tx.logisticsCustodyTransfer.create({
          data: {
            shipmentId: shipment.id,
            fromUserId: actor.iamUserId,
            toUserId: custodyTransfer.toUserId,
            transferStage: custodyTransfer.transferStage,
            sealIntact: custodyTransfer.sealIntact,
            tarpaulinSecured: custodyTransfer.tarpaulinSecured,
            notes: notes ?? null,
          },
        });
      }

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "LOGISTICS_OPERATOR",
          portalCode: "OPERATIONS",
          actionType: `LOGISTICS_${eventType}`,
          entityType: "logistics_shipments",
          entityId: shipment.id,
          previousState: { status: shipment.status },
          newState: {
            status: transition.nextStatus,
            eventType,
            locationLabel,
          },
        },
        tx,
      );

      return {
        shipmentCode: shipment.shipmentCode,
        status: transition.nextStatus,
        event,
      };
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleAuthError(error);
  }
}
