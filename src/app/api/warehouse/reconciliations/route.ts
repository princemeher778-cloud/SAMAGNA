import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError } from "@/lib/auth/require-permission";
import { requireWarehouseAccess } from "@/lib/auth/scope";
import { warehouseReconciliationSchema } from "@/lib/warehouse/validation";

export async function POST(request: NextRequest) {
  try {
    const actor = await requireAuthenticatedUser();
    const isAuthorized =
      actor.permissions.has(PERMISSIONS.WAREHOUSE_RECEIPT_CONFIRM) ||
      actor.permissions.has(PERMISSIONS.WAREHOUSE_STOCK_ADJUST_APPROVE);

    if (!isAuthorized) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to record stock reconciliations.",
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const parsed = warehouseReconciliationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid reconciliation payload." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const db = getDb();

    const inv = await db.warehouseInventory.findUnique({
      where: { id: data.inventoryId },
    });
    if (!inv) {
      return NextResponse.json({ error: "Inventory record not found." }, { status: 404 });
    }

    await requireWarehouseAccess(actor, inv.warehouseId);

    const physicalGrams = BigInt(data.physicalGrams);
    const varianceGrams = physicalGrams - inv.onHandGrams;

    const record = await db.$transaction(async (tx) => {
      const rec = await tx.warehouseStockReconciliation.create({
        data: {
          warehouseId: inv.warehouseId,
          inventoryId: inv.id,
          bookGrams: inv.onHandGrams,
          physicalGrams,
          varianceGrams,
          verifiedByUserId: actor.iamUserId,
          notes: data.notes ?? null,
          status: varianceGrams === BigInt(0) ? "MATCHED" : "VARIANCE_FLAGGED",
        },
      });

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "WAREHOUSE_MANAGER",
          portalCode: "OPERATIONS",
          actionType: "WAREHOUSE_STOCK_RECONCILED",
          entityType: "warehouse_stock_reconciliations",
          entityId: rec.id,
          newState: {
            inventoryId: inv.id,
            bookGrams: Number(inv.onHandGrams),
            physicalGrams: Number(physicalGrams),
            varianceGrams: Number(varianceGrams),
            status: rec.status,
          },
        },
        tx,
      );

      return rec;
    });

    return NextResponse.json(
      {
        ok: true,
        reconciliation: {
          id: record.id,
          bookGrams: Number(record.bookGrams),
          physicalGrams: Number(record.physicalGrams),
          varianceGrams: Number(record.varianceGrams),
          status: record.status,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleAuthError(error);
  }
}
