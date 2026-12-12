import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError, requirePermission } from "@/lib/auth/require-permission";
import { requireWarehouseAccess } from "@/lib/auth/scope";
import { calculateShrinkageMetrics } from "@/lib/warehouse/shrinkage";
import { warehouseIntakeSchema } from "@/lib/warehouse/validation";

export async function POST(request: NextRequest) {
  try {
    const actor = await requirePermission(PERMISSIONS.WAREHOUSE_RECEIPT_CONFIRM);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const parsed = warehouseIntakeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid warehouse intake payload.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const data = parsed.data;
    await requireWarehouseAccess(actor, data.warehouseId);

    const db = getDb();

    const existingMovement = await db.warehouseInventoryMovement.findUnique({
      where: { idempotencyKey: data.idempotencyKey },
      select: { id: true, inventoryId: true, balanceAfterGrams: true },
    });
    if (existingMovement) {
      return NextResponse.json({
        ok: true,
        deduplicated: true,
        inventoryId: existingMovement.inventoryId,
      });
    }

    const batch = await db.produceBatch.findUnique({
      where: { id: data.batchId },
      include: {
        product: { select: { id: true, allowableTransitShrinkageBps: true } },
        shipmentItems: {
          include: {
            shipment: { select: { id: true, warehouseReceipt: { select: { id: true } } } },
          },
          take: 1,
        },
      },
    });

    if (!batch) {
      return NextResponse.json({ error: "Batch not found." }, { status: 404 });
    }

    const existingInv = await db.warehouseInventory.findUnique({
      where: {
        warehouseId_batchId: {
          warehouseId: data.warehouseId,
          batchId: data.batchId,
        },
      },
      select: { id: true },
    });

    if (existingInv) {
      return NextResponse.json(
        { error: "Batch has already been intaken into this warehouse." },
        { status: 409 },
      );
    }

    const receivedNetGrams = BigInt(data.receivedNetGrams);
    const shrinkage = calculateShrinkageMetrics(
      batch.totalNetGrams,
      receivedNetGrams,
      batch.product.allowableTransitShrinkageBps || 200,
    );

    if (shrinkage.isDiscrepancyFlagged && !data.discrepancyReason) {
      return NextResponse.json(
        {
          error:
            "Variance exceeds allowable shrinkage threshold. Please provide a discrepancy reason.",
        },
        { status: 400 },
      );
    }

    const result = await db.$transaction(async (tx) => {
      const inventory = await tx.warehouseInventory.create({
        data: {
          warehouseId: data.warehouseId,
          batchId: batch.id,
          productId: batch.productId,
          storageBayCode: data.storageBayCode ?? null,
          gradeCode: data.gradeCode,
          onHandGrams: receivedNetGrams,
          allocatedGrams: BigInt(0),
          reservedGrams: BigInt(0),
          status: shrinkage.isDiscrepancyFlagged ? "QUARANTINED" : "AVAILABLE",
        },
      });

      const movementNotes = [
        `Original batch net: ${Number(batch.totalNetGrams)}g; Warehouse received: ${data.receivedNetGrams}g; Variance: ${Number(shrinkage.varianceGrams)}g (${shrinkage.shrinkagePercent}%).`,
        data.conditionNotes,
        data.discrepancyReason ? `Discrepancy: ${data.discrepancyReason}` : null,
      ]
        .filter(Boolean)
        .join(" ");

      const movement = await tx.warehouseInventoryMovement.create({
        data: {
          idempotencyKey: data.idempotencyKey,
          inventoryId: inventory.id,
          movementType: "INWARD_RECEIPT",
          deltaGrams: receivedNetGrams,
          balanceAfterGrams: receivedNetGrams,
          referenceType: "PRODUCE_BATCH",
          referenceId: batch.id,
          actorUserId: actor.iamUserId,
          notes: movementNotes,
        },
      });

      const linkedShipment = batch.shipmentItems[0]?.shipment;
      let receiptId: string | null = null;
      if (linkedShipment && !linkedShipment.warehouseReceipt) {
        const arrivalGross = receivedNetGrams + BigInt(data.receivedTareGrams);
        const receipt = await tx.warehouseReceipt.create({
          data: {
            receiptCode: `RCPT-${Date.now().toString(36).toUpperCase()}`,
            warehouseId: data.warehouseId,
            shipmentId: linkedShipment.id,
            receivedByUserId: actor.iamUserId,
            arrivalGrossGrams: arrivalGross,
            arrivalTareGrams: BigInt(data.receivedTareGrams),
            arrivalNetGrams: receivedNetGrams,
            allowableShrinkageGrams: shrinkage.allowableShrinkageGrams,
            unexplainedVarianceGrams: shrinkage.unexplainedVarianceGrams,
            quarantineTriggered: shrinkage.isDiscrepancyFlagged,
            notes: movementNotes,
          },
        });
        receiptId = receipt.id;
      }

      // Preserve original ProduceBatch.totalNetGrams untouched; update status & destination only
      await tx.produceBatch.update({
        where: { id: batch.id },
        data: {
          destinationWarehouseId: data.warehouseId,
          status: shrinkage.isDiscrepancyFlagged
            ? "QUARANTINED"
            : "RECEIVED_AT_WAREHOUSE",
        },
      });

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "WAREHOUSE_MANAGER",
          portalCode: "OPERATIONS",
          actionType: "WAREHOUSE_INTAKE_RECORDED",
          entityType: "warehouse_inventory",
          entityId: inventory.id,
          previousState: {
            batchId: batch.id,
            batchCode: batch.batchCode,
            originalNetGrams: Number(batch.totalNetGrams),
          },
          newState: {
            warehouseId: data.warehouseId,
            receivedNetGrams: Number(receivedNetGrams),
            varianceGrams: Number(shrinkage.varianceGrams),
            shrinkagePercent: shrinkage.shrinkagePercent,
            isDiscrepancyFlagged: shrinkage.isDiscrepancyFlagged,
            status: inventory.status,
            receiptId,
          },
        },
        tx,
      );

      return { inventory, movement };
    });

    return NextResponse.json(
      {
        ok: true,
        inventoryId: result.inventory.id,
        status: result.inventory.status,
        shrinkage: {
          originalNetGrams: Number(shrinkage.originalNetGrams),
          receivedNetGrams: Number(shrinkage.receivedNetGrams),
          varianceGrams: Number(shrinkage.varianceGrams),
          shrinkagePercent: shrinkage.shrinkagePercent,
          isDiscrepancyFlagged: shrinkage.isDiscrepancyFlagged,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Batch has already been intaken into this warehouse." },
        { status: 409 },
      );
    }
    return handleAuthError(error);
  }
}
