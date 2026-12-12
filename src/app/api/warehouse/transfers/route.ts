import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { AuthError } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError, requirePermission } from "@/lib/auth/require-permission";
import { requireWarehouseAccess } from "@/lib/auth/scope";
import { warehouseTransferSchema } from "@/lib/warehouse/validation";

export async function POST(request: NextRequest) {
  try {
    const actor = await requirePermission(PERMISSIONS.WAREHOUSE_RECEIPT_CONFIRM);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const parsed = warehouseTransferSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid transfer payload." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const db = getDb();

    const existingMove = await db.warehouseInventoryMovement.findUnique({
      where: { idempotencyKey: data.idempotencyKey },
      select: { id: true, balanceAfterGrams: true },
    });
    if (existingMove) {
      return NextResponse.json({
        ok: true,
        deduplicated: true,
        balanceAfterGrams: Number(existingMove.balanceAfterGrams),
      });
    }

    const sourceInv = await db.warehouseInventory.findUnique({
      where: { id: data.sourceInventoryId },
    });
    if (!sourceInv) {
      return NextResponse.json({ error: "Source inventory not found." }, { status: 404 });
    }

    await requireWarehouseAccess(actor, sourceInv.warehouseId);
    if (data.mode === "TRANSFER") {
      if (!data.targetWarehouseId || data.targetWarehouseId === sourceInv.warehouseId) {
        return NextResponse.json(
          { error: "Valid distinct target warehouse ID is required for transfers." },
          { status: 400 },
        );
      }
      await requireWarehouseAccess(actor, data.targetWarehouseId);
    }

    const dispatchGrams = BigInt(data.dispatchedGrams);
    const availableGrams =
      sourceInv.onHandGrams - sourceInv.allocatedGrams - sourceInv.reservedGrams;

    if (availableGrams < dispatchGrams) {
      return NextResponse.json(
        {
          error: `Insufficient available stock (${Number(availableGrams)}g available, ${data.dispatchedGrams}g requested).`,
        },
        { status: 409 },
      );
    }

    const newBalance = sourceInv.onHandGrams - dispatchGrams;

    const result = await db.$transaction(async (tx) => {
      const claimed = await tx.warehouseInventory.updateMany({
        where: { id: sourceInv.id, onHandGrams: sourceInv.onHandGrams },
        data: {
          onHandGrams: newBalance,
          status: newBalance === BigInt(0) ? "DEPLETED" : sourceInv.status,
        },
      });
      if (claimed.count !== 1) {
        throw new AuthError(
          409,
          "FORBIDDEN",
          "Inventory balance changed concurrently. Please refresh and retry.",
        );
      }

      const updatedSource = await tx.warehouseInventory.findUniqueOrThrow({
        where: { id: sourceInv.id },
      });

      await tx.warehouseInventoryMovement.create({
        data: {
          idempotencyKey: data.idempotencyKey,
          inventoryId: sourceInv.id,
          movementType: "DISPATCH",
          deltaGrams: -dispatchGrams,
          balanceAfterGrams: newBalance,
          referenceType: data.mode === "TRANSFER" ? "WAREHOUSE_TRANSFER" : "WAREHOUSE_DISPATCH",
          referenceId: data.targetWarehouseId ?? sourceInv.id,
          actorUserId: actor.iamUserId,
          notes: data.notes ?? `${data.mode} of ${data.dispatchedGrams}g`,
        },
      });

      if (data.mode === "TRANSFER" && data.targetWarehouseId) {
        const targetInv = await tx.warehouseInventory.upsert({
          where: {
            warehouseId_batchId: {
              warehouseId: data.targetWarehouseId,
              batchId: sourceInv.batchId,
            },
          },
          update: {
            onHandGrams: { increment: dispatchGrams },
            status: "AVAILABLE",
          },
          create: {
            warehouseId: data.targetWarehouseId,
            batchId: sourceInv.batchId,
            productId: sourceInv.productId,
            gradeCode: sourceInv.gradeCode,
            onHandGrams: dispatchGrams,
            allocatedGrams: BigInt(0),
            reservedGrams: BigInt(0),
            status: "AVAILABLE",
          },
        });

        await tx.warehouseInventoryMovement.create({
          data: {
            idempotencyKey: `${data.idempotencyKey}:inbound`,
            inventoryId: targetInv.id,
            movementType: "INWARD_RECEIPT",
            deltaGrams: dispatchGrams,
            balanceAfterGrams: targetInv.onHandGrams,
            referenceType: "WAREHOUSE_TRANSFER",
            referenceId: sourceInv.id,
            actorUserId: actor.iamUserId,
            notes: `Inbound transfer from warehouse ${sourceInv.warehouseId}`,
          },
        });
      }

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "WAREHOUSE_MANAGER",
          portalCode: "OPERATIONS",
          actionType:
            data.mode === "TRANSFER"
              ? "WAREHOUSE_STOCK_TRANSFERRED"
              : "WAREHOUSE_STOCK_DISPATCHED",
          entityType: "warehouse_inventory",
          entityId: sourceInv.id,
          previousState: { onHandGrams: Number(sourceInv.onHandGrams) },
          newState: {
            onHandGrams: Number(newBalance),
            dispatchedGrams: data.dispatchedGrams,
            targetWarehouseId: data.targetWarehouseId ?? null,
          },
        },
        tx,
      );

      return updatedSource;
    });

    return NextResponse.json({
      ok: true,
      inventoryId: result.id,
      balanceAfterGrams: Number(result.onHandGrams),
      status: result.status,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return handleAuthError(error);
    }
    return handleAuthError(error);
  }
}
