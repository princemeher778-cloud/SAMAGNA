import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { handleAuthError } from "@/lib/auth/require-permission";
import { getScopeIds, hasStateWideScope } from "@/lib/auth/scope";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { getDb } from "@/lib/db";
import type { CanonicalRoleCode } from "@/lib/auth/roles";
import { createShipmentSchema } from "@/lib/logistics/validation";

const LOGISTICS_READ_ROLES: readonly CanonicalRoleCode[] = [
  "LOGISTICS_OPERATOR",
  "WAREHOUSE_MANAGER",
  "COLLECTION_MANAGER",
  "SUPERVISOR_ADMIN",
  "SUPER_ADMIN",
  "AUDIT_REVIEWER",
];

const LOGISTICS_WRITE_ROLES: readonly CanonicalRoleCode[] = [
  "LOGISTICS_OPERATOR",
  "WAREHOUSE_MANAGER",
  "COLLECTION_MANAGER",
  "SUPERVISOR_ADMIN",
  "SUPER_ADMIN",
];

export async function GET() {
  try {
    const actor = await requireAuthenticatedUser();
    if (!actor.roleCode || !LOGISTICS_READ_ROLES.includes(actor.roleCode)) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to view logistics shipments.",
      );
    }

    const db = getDb();
    const isGlobal =
      hasStateWideScope(actor) || actor.roleCode === "SUPER_ADMIN";
    const centreIds = getScopeIds(actor, "COLLECTION_CENTRE");
    const warehouseIds = getScopeIds(actor, "WAREHOUSE");

    const shipmentScope = isGlobal
      ? {}
      : {
          OR: [
            ...(centreIds.length > 0 ? [{ originCentreId: { in: centreIds } }] : []),
            ...(warehouseIds.length > 0
              ? [
                  { originWarehouseId: { in: warehouseIds } },
                  { destinationWarehouseId: { in: warehouseIds } },
                ]
              : []),
          ],
        };

    const [shipments, readyBatches, operators, vehicles, warehouses] =
      await Promise.all([
        db.logisticsShipment.findMany({
          where: shipmentScope,
          orderBy: { createdAt: "desc" },
          take: 50,
          select: {
            id: true,
            shipmentCode: true,
            status: true,
            sealTagRef: true,
            waybillNumber: true,
            dispatchedNetGrams: true,
            dispatchedGrossGrams: true,
            dispatchedAt: true,
            deliveredAt: true,
            operator: { select: { name: true, operatorCode: true } },
            vehicle: { select: { registrationPlate: true, vehicleType: true } },
            destinationWarehouse: { select: { nameEn: true, warehouseCode: true } },
            items: {
              select: {
                id: true,
                dispatchedGrams: true,
                batch: { select: { batchCode: true } },
              },
            },
            trackingEvents: {
              orderBy: { occurredAt: "desc" },
              take: 5,
              select: {
                id: true,
                eventType: true,
                locationLabel: true,
                notes: true,
                occurredAt: true,
              },
            },
          },
        }),
        db.produceBatch.findMany({
          where: { status: "QC_PASSED" },
          orderBy: { createdAt: "desc" },
          take: 50,
          select: {
            id: true,
            batchCode: true,
            totalNetGrams: true,
            centreId: true,
            product: { select: { nameEn: true } },
          },
        }),
        db.logisticsOperator.findMany({
          where: { isActive: true },
          select: { id: true, name: true, operatorCode: true },
        }),
        db.logisticsVehicle.findMany({
          where: { isActive: true },
          select: { id: true, operatorId: true, registrationPlate: true, vehicleType: true },
        }),
        db.geoWarehouse.findMany({
          where: { status: "ACTIVE" },
          select: { id: true, nameEn: true, warehouseCode: true },
        }),
      ]);

    return NextResponse.json({
      shipments: shipments.map((s) => ({
        ...s,
        dispatchedNetGrams: Number(s.dispatchedNetGrams),
        dispatchedGrossGrams: Number(s.dispatchedGrossGrams),
        items: s.items.map((i) => ({
          ...i,
          dispatchedGrams: Number(i.dispatchedGrams),
        })),
      })),
      readyBatches: readyBatches.map((b) => ({
        ...b,
        totalNetGrams: Number(b.totalNetGrams),
      })),
      operators,
      vehicles,
      warehouses,
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAuthenticatedUser();
    if (!actor.roleCode || !LOGISTICS_WRITE_ROLES.includes(actor.roleCode)) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to create logistics shipments.",
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = createShipmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid shipment payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const db = getDb();
    const {
      operatorId,
      vehicleId,
      batchIds,
      destinationWarehouseId,
      destinationAddress,
      sealTagRef,
      waybillNumber,
      dispatchedGrossGrams,
    } = parsed.data;

    const batches = await db.produceBatch.findMany({
      where: { id: { in: batchIds } },
      select: {
        id: true,
        batchCode: true,
        centreId: true,
        status: true,
        totalNetGrams: true,
      },
    });

    if (batches.length !== batchIds.length) {
      return NextResponse.json(
        { error: "One or more selected batches were not found." },
        { status: 404 },
      );
    }

    const nonQcPassed = batches.find((b) => b.status !== "QC_PASSED");
    if (nonQcPassed) {
      return NextResponse.json(
        {
          error: `Batch ${nonQcPassed.batchCode} is ${nonQcPassed.status}; only QC_PASSED batches can be shipped.`,
        },
        { status: 409 },
      );
    }

    const totalNetGrams = batches.reduce(
      (sum, b) => sum + Number(b.totalNetGrams),
      0,
    );
    if (dispatchedGrossGrams < totalNetGrams) {
      return NextResponse.json(
        { error: "Dispatched gross weight cannot be less than total batch net weight." },
        { status: 400 },
      );
    }

    const shipmentCode = `SHP-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

    const shipment = await db.$transaction(async (tx) => {
      const claim = await tx.produceBatch.updateMany({
        where: { id: { in: batchIds }, status: "QC_PASSED" },
        data: { status: "IN_TRANSIT" },
      });
      if (claim.count !== batchIds.length) {
        return "CONFLICT" as const;
      }

      const created = await tx.logisticsShipment.create({
        data: {
          shipmentCode,
          operatorId,
          vehicleId,
          originCentreId: batches[0].centreId,
          destinationWarehouseId: destinationWarehouseId ?? null,
          destinationAddress: destinationAddress ?? null,
          waybillNumber: waybillNumber ?? null,
          sealTagRef,
          dispatchedGrossGrams: BigInt(dispatchedGrossGrams),
          dispatchedNetGrams: BigInt(totalNetGrams),
          dispatchedByUserId: actor.iamUserId,
          status: "CREATED",
        },
        select: {
          id: true,
          shipmentCode: true,
          status: true,
          dispatchedNetGrams: true,
        },
      });

      for (const b of batches) {
        await tx.logisticsShipmentItem.create({
          data: {
            shipmentId: created.id,
            batchId: b.id,
            dispatchedGrams: b.totalNetGrams,
          },
        });
      }

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "LOGISTICS_OPERATOR",
          portalCode: "OPERATIONS",
          actionType: "LOGISTICS_SHIPMENT_CREATED",
          entityType: "logistics_shipments",
          entityId: created.id,
          newState: {
            shipmentCode: created.shipmentCode,
            batchIds,
            dispatchedNetGrams: totalNetGrams,
          },
        },
        tx,
      );

      return created;
    });

    if (shipment === "CONFLICT") {
      return NextResponse.json(
        { error: "One or more batches were already assigned to another shipment." },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        shipment: {
          ...shipment,
          dispatchedNetGrams: Number(shipment.dispatchedNetGrams),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleAuthError(error);
  }
}
