import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError } from "@/lib/auth/require-permission";
import { requireWarehouseAccess } from "@/lib/auth/scope";
import { warehouseAdjustmentSchema } from "@/lib/warehouse/validation";

export async function POST(request: NextRequest) {
  try {
    const actor = await requireAuthenticatedUser();
    const isAuthorized =
      actor.permissions.has(PERMISSIONS.WAREHOUSE_STOCK_ADJUST_APPROVE) ||
      actor.permissions.has(PERMISSIONS.WAREHOUSE_RECEIPT_CONFIRM);

    if (!isAuthorized) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to adjust warehouse stock.",
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const parsed = warehouseAdjustmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid adjustment payload." },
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

    const inv = await db.warehouseInventory.findUnique({
      where: { id: data.inventoryId },
    });
    if (!inv) {
      return NextResponse.json({ error: "Inventory record not found." }, { status: 404 });
    }

    await requireWarehouseAccess(actor, inv.warehouseId);

    const deltaGrams = BigInt(data.adjustmentGrams);
    const newBalance = inv.onHandGrams + deltaGrams;
    const minAllowed = inv.allocatedGrams + inv.reservedGrams;

    if (newBalance < minAllowed) {
      return NextResponse.json(
        {
          error: `Adjustment would reduce stock (${Number(newBalance)}g) below allocated/reserved minimum (${Number(minAllowed)}g).`,
        },
        { status: 409 },
      );
    }

    const result = await db.$transaction(async (tx) => {
      const claimed = await tx.warehouseInventory.updateMany({
        where: { id: inv.id, onHandGrams: inv.onHandGrams },
        data: {
          onHandGrams: newBalance,
          status: newBalance === BigInt(0) ? "DEPLETED" : inv.status,
        },
      });
      if (claimed.count !== 1) {
        throw new AuthError(
          409,
          "FORBIDDEN",
          "Inventory balance changed concurrently. Please refresh and retry.",
        );
      }

      const adjustment = await tx.warehouseStockAdjustment.create({
        data: {
          inventoryId: inv.id,
          adjustmentGrams: deltaGrams,
          reason: data.reason,
          requestedByUserId: actor.iamUserId,
          status: "PENDING_APPROVAL",
        },
      });

      const updatedInv = await tx.warehouseInventory.findUniqueOrThrow({
        where: { id: inv.id },
      });

      await tx.warehouseInventoryMovement.create({
        data: {
          idempotencyKey: data.idempotencyKey,
          inventoryId: inv.id,
          movementType: "ADJUSTMENT",
          deltaGrams,
          balanceAfterGrams: newBalance,
          referenceType: "WAREHOUSE_ADJUSTMENT",
          referenceId: adjustment.id,
          actorUserId: actor.iamUserId,
          notes: data.reason,
        },
      });

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "WAREHOUSE_MANAGER",
          portalCode: "OPERATIONS",
          actionType: "WAREHOUSE_STOCK_ADJUSTED",
          entityType: "warehouse_stock_adjustments",
          entityId: adjustment.id,
          previousState: { onHandGrams: Number(inv.onHandGrams) },
          newState: {
            onHandGrams: Number(newBalance),
            adjustmentGrams: data.adjustmentGrams,
            reason: data.reason,
          },
        },
        tx,
      );

      return { adjustment, updatedInv };
    });

    return NextResponse.json(
      {
        ok: true,
        adjustmentId: result.adjustment.id,
        balanceAfterGrams: Number(result.updatedInv.onHandGrams),
      },
      { status: 201 },
    );
  } catch (error) {
    return handleAuthError(error);
  }
}
