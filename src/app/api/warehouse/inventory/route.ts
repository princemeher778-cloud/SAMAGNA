import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError } from "@/lib/auth/require-permission";
import { getScopeIds, hasStateWideScope } from "@/lib/auth/scope";

export async function GET() {
  try {
    const actor = await requireAuthenticatedUser();
    const canView =
      actor.permissions.has(PERMISSIONS.WAREHOUSE_RECEIPT_CONFIRM) ||
      actor.permissions.has(PERMISSIONS.WAREHOUSE_STOCK_ADJUST_APPROVE) ||
      actor.permissions.has(PERMISSIONS.DASHBOARD_SUPPLY_CHAIN_MONITOR_VIEW) ||
      actor.permissions.has(PERMISSIONS.IAM_USERS_MANAGE);

    if (!canView) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to view warehouse inventory.",
      );
    }

    const db = getDb();
    const isGlobal =
      hasStateWideScope(actor) || actor.roleCode === "SUPER_ADMIN";
    const warehouseIds = getScopeIds(actor, "WAREHOUSE");
    const districtIds = getScopeIds(actor, "DISTRICT");

    const warehouseFilter = isGlobal
      ? {}
      : {
          OR: [
            ...(warehouseIds.length > 0 ? [{ id: { in: warehouseIds } }] : []),
            ...(districtIds.length > 0 ? [{ districtId: { in: districtIds } }] : []),
          ],
        };

    const hasAnyScope =
      isGlobal || warehouseIds.length > 0 || districtIds.length > 0;

    const warehouses = hasAnyScope
      ? await db.geoWarehouse.findMany({
          where: { status: "ACTIVE", ...warehouseFilter },
          select: {
            id: true,
            warehouseCode: true,
            nameEn: true,
            districtId: true,
            district: { select: { nameEn: true } },
          },
          orderBy: { nameEn: "asc" },
        })
      : [];

    const allowedWhIds = warehouses.map((w) => w.id);

    const [inventory, movements, incomingBatches] =
      allowedWhIds.length > 0
        ? await Promise.all([
            db.warehouseInventory.findMany({
              where: { warehouseId: { in: allowedWhIds } },
              include: {
                warehouse: { select: { id: true, warehouseCode: true, nameEn: true } },
                product: { select: { id: true, productCode: true, nameEn: true } },
                batch: {
                  select: {
                    id: true,
                    batchCode: true,
                    totalNetGrams: true,
                    totalBags: true,
                    status: true,
                  },
                },
              },
              orderBy: { updatedAt: "desc" },
              take: 100,
            }),
            db.warehouseInventoryMovement.findMany({
              where: { inventory: { warehouseId: { in: allowedWhIds } } },
              include: {
                inventory: {
                  select: {
                    batch: { select: { batchCode: true } },
                    warehouse: { select: { warehouseCode: true } },
                  },
                },
              },
              orderBy: { occurredAt: "desc" },
              take: 50,
            }),
            db.produceBatch.findMany({
              where: {
                status: { in: ["READY_FOR_QC", "QC_PASSED", "IN_TRANSIT"] },
                warehouseStock: { none: {} },
              },
              include: {
                product: { select: { id: true, productCode: true, nameEn: true } },
                centre: { select: { id: true, centreCode: true, nameEn: true } },
              },
              orderBy: { createdAt: "desc" },
              take: 50,
            }),
          ])
        : [[], [], []];

    return NextResponse.json({
      warehouses,
      inventory: inventory.map((inv) => ({
        id: inv.id,
        warehouseId: inv.warehouseId,
        warehouse: inv.warehouse,
        product: inv.product,
        batch: {
          ...inv.batch,
          totalNetGrams: Number(inv.batch.totalNetGrams),
        },
        storageBayCode: inv.storageBayCode,
        gradeCode: inv.gradeCode,
        onHandGrams: Number(inv.onHandGrams),
        allocatedGrams: Number(inv.allocatedGrams),
        reservedGrams: Number(inv.reservedGrams),
        availableGrams:
          Number(inv.onHandGrams) -
          Number(inv.allocatedGrams) -
          Number(inv.reservedGrams),
        status: inv.status,
      })),
      movements: movements.map((m) => ({
        id: m.id,
        movementType: m.movementType,
        deltaGrams: Number(m.deltaGrams),
        balanceAfterGrams: Number(m.balanceAfterGrams),
        referenceType: m.referenceType,
        notes: m.notes,
        occurredAt: m.occurredAt.toISOString(),
        batchCode: m.inventory.batch.batchCode,
        warehouseCode: m.inventory.warehouse.warehouseCode,
      })),
      incomingBatches: incomingBatches.map((b) => ({
        id: b.id,
        batchCode: b.batchCode,
        totalNetGrams: Number(b.totalNetGrams),
        totalBags: b.totalBags,
        status: b.status,
        product: b.product,
        centre: b.centre,
      })),
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
