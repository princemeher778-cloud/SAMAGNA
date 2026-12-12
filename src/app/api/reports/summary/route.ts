import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { handleAuthError } from "@/lib/auth/require-permission";
import { getScopeIds, hasStateWideScope } from "@/lib/auth/scope";
import type { CanonicalRoleCode } from "@/lib/auth/roles";

const ALLOWED_REPORT_ROLES: readonly CanonicalRoleCode[] = [
  "SUPERVISOR_ADMIN",
  "SUPER_ADMIN",
  "AUDIT_REVIEWER",
  "COLLECTION_MANAGER",
  "WAREHOUSE_MANAGER",
  "FINANCE_INITIATOR",
  "FINANCE_APPROVER",
  "SHG_FACILITATOR",
];

export async function GET() {
  try {
    const actor = await requireAuthenticatedUser();
    if (!actor.roleCode || !ALLOWED_REPORT_ROLES.includes(actor.roleCode)) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to view institutional operational reports.",
      );
    }

    const db = getDb();
    const isGlobal =
      hasStateWideScope(actor) || actor.roleCode === "SUPER_ADMIN";
    const centreIds = getScopeIds(actor, "COLLECTION_CENTRE");
    const warehouseIds = getScopeIds(actor, "WAREHOUSE");
    const communityIds = getScopeIds(actor, "COMMUNITY");

    const centreFilter = isGlobal
      ? {}
      : centreIds.length > 0
        ? { centreId: { in: centreIds } }
        : { id: "00000000-0000-0000-0000-000000000000" };

    const warehouseFilter = isGlobal
      ? {}
      : warehouseIds.length > 0
        ? { warehouseId: { in: warehouseIds } }
        : { id: "00000000-0000-0000-0000-000000000000" };

    const pickupFilter = isGlobal
      ? {}
      : {
          OR: [
            ...(centreIds.length > 0 ? [{ centreId: { in: centreIds } }] : []),
            ...(communityIds.length > 0 ? [{ communityId: { in: communityIds } }] : []),
          ],
        };

    const [
      totalCollections,
      collectionItemsAgg,
      pickupCounts,
      totalBatches,
      qrBatches,
      quarantinedBatches,
      warehouseStockAgg,
      orders,
      openGrievances,
      resolvedGrievances,
    ] = await Promise.all([
      db.produceCollection.count({ where: centreFilter }),
      db.produceCollectionItem.aggregate({
        _sum: { acceptedNetGrams: true },
        where: { collection: centreFilter },
      }),
      db.producePickupRequest.groupBy({
        by: ["status"],
        _count: { _all: true },
        where: pickupFilter,
      }),
      db.produceBatch.count({ where: centreFilter }),
      db.produceBatch.count({
        where: { ...centreFilter, qrCodes: { some: { status: "ACTIVE" } } },
      }),
      db.produceBatch.count({
        where: { ...centreFilter, status: "QUARANTINED" },
      }),
      db.warehouseInventory.aggregate({
        _sum: { onHandGrams: true, allocatedGrams: true, reservedGrams: true },
        where: warehouseFilter,
      }),
      db.marketplaceOrder.findMany({
        select: { paymentStatus: true, totalPaise: true },
      }),
      db.grievanceCase.count({
        where: { status: { notIn: ["RESOLVED", "CLOSED"] } },
      }),
      db.grievanceCase.count({
        where: { status: { in: ["RESOLVED", "CLOSED"] } },
      }),
    ]);

    let pendingPaymentPaise = BigInt(0);
    let verifiedPaymentPaise = BigInt(0);
    for (const o of orders) {
      if (o.paymentStatus === "PAID") {
        verifiedPaymentPaise += o.totalPaise;
      } else if (o.paymentStatus !== "REFUNDED") {
        pendingPaymentPaise += o.totalPaise;
      }
    }

    return NextResponse.json({
      procurement: {
        totalCollections,
        verifiedNetGrams: Number(collectionItemsAgg._sum.acceptedNetGrams ?? 0),
        pickupsByStatus: pickupCounts.map((p) => ({
          status: p.status,
          count: p._count._all,
        })),
      },
      traceability: {
        totalBatches,
        qrTaggedBatches: qrBatches,
        quarantinedBatches,
      },
      commerceAndWarehouse: {
        totalOrders: orders.length,
        pendingPaymentPaise: Number(pendingPaymentPaise),
        verifiedPaymentPaise: Number(verifiedPaymentPaise),
        warehouseOnHandGrams: Number(warehouseStockAgg._sum.onHandGrams ?? 0),
        warehouseAllocatedGrams: Number(warehouseStockAgg._sum.allocatedGrams ?? 0),
        warehouseReservedGrams: Number(warehouseStockAgg._sum.reservedGrams ?? 0),
      },
      grievances: {
        openCases: openGrievances,
        resolvedCases: resolvedGrievances,
      },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
