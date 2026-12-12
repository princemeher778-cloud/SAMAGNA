import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError } from "@/lib/auth/require-permission";
import { requireWarehouseAccess } from "@/lib/auth/scope";
import { createListingSchema } from "@/lib/commerce/validation";

export async function GET(request: NextRequest) {
  try {
    const actor = await requireAuthenticatedUser();
    const includeAll = request.nextUrl.searchParams.get("all") === "true";
    const db = getDb();

    const isSellerOrStaff =
      actor.permissions.has(PERMISSIONS.MARKETPLACE_LISTING_MANAGE) ||
      actor.permissions.has(PERMISSIONS.WAREHOUSE_RECEIPT_CONFIRM) ||
      actor.permissions.has(PERMISSIONS.IAM_USERS_MANAGE);

    const listings = await db.marketplaceListing.findMany({
      where:
        includeAll && isSellerOrStaff
          ? {}
          : { status: "PUBLISHED", availableUnits: { gt: 0 } },
      include: {
        product: {
          select: {
            id: true,
            productCode: true,
            nameEn: true,
            nameLocal: true,
            category: { select: { nameEn: true } },
          },
        },
        warehouse: {
          select: {
            id: true,
            warehouseCode: true,
            nameEn: true,
            district: { select: { nameEn: true } },
          },
        },
        seller: {
          select: {
            id: true,
            sellerCode: true,
            sellerCategory: true,
            verificationStatus: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({
      items: listings.map((l) => ({
        id: l.id,
        listingCode: l.listingCode,
        title: l.title,
        saleChannel: l.saleChannel,
        unitWeightGrams: Number(l.unitWeightGrams),
        unitPricePaise: Number(l.unitPricePaise),
        minOrderUnits: l.minOrderUnits,
        availableUnits: l.availableUnits,
        availableTotalGrams: Number(l.unitWeightGrams) * l.availableUnits,
        status: l.status,
        product: l.product,
        warehouse: l.warehouse,
        seller: l.seller,
      })),
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await requireAuthenticatedUser();
    const canList =
      actor.permissions.has(PERMISSIONS.MARKETPLACE_LISTING_MANAGE) ||
      actor.permissions.has(PERMISSIONS.WAREHOUSE_STOCK_ALLOCATE) ||
      actor.permissions.has(PERMISSIONS.WAREHOUSE_RECEIPT_CONFIRM) ||
      actor.permissions.has(PERMISSIONS.IAM_USERS_MANAGE);

    if (!canList) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to publish commercial listings.",
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const parsed = createListingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid listing details.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const db = getDb();

    const inv = await db.warehouseInventory.findUnique({
      where: { id: data.inventoryId },
      include: { warehouse: { select: { id: true, nameEn: true } } },
    });
    if (!inv || inv.status !== "AVAILABLE") {
      return NextResponse.json(
        { error: "Selected warehouse inventory is unavailable or quarantined." },
        { status: 400 },
      );
    }

    if (actor.roleCode !== "MARKETPLACE_SELLER") {
      await requireWarehouseAccess(actor, inv.warehouseId);
    }

    const requiredGrams = BigInt(data.unitWeightGrams) * BigInt(data.availableUnits);
    const availableGrams = inv.onHandGrams - inv.allocatedGrams - inv.reservedGrams;
    if (availableGrams < requiredGrams) {
      return NextResponse.json(
        {
          error: `Insufficient warehouse stock to list (${Number(availableGrams)}g available, ${Number(requiredGrams)}g required).`,
        },
        { status: 409 },
      );
    }

    let seller = await db.marketplaceSeller.findFirst({
      where: { ownerUserId: actor.iamUserId, isActive: true },
    });
    if (!seller && actor.roleCode !== "MARKETPLACE_SELLER") {
      seller = await db.marketplaceSeller.findFirst({
        where: { isActive: true, verificationStatus: "VERIFIED" },
      });
    }
    if (!seller) {
      return NextResponse.json(
        {
          error:
            "No verified Marketplace Seller profile is registered for this account.",
        },
        { status: 403 },
      );
    }

    const listingCode = `LST-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;

    const created = await db.$transaction(async (tx) => {
      const claimed = await tx.warehouseInventory.updateMany({
        where: { id: inv.id, allocatedGrams: inv.allocatedGrams },
        data: { allocatedGrams: inv.allocatedGrams + requiredGrams },
      });
      if (claimed.count !== 1) {
        throw new AuthError(
          409,
          "FORBIDDEN",
          "Warehouse stock changed concurrently. Please retry.",
        );
      }

      const stockAlloc = await tx.warehouseStockAllocation.create({
        data: {
          inventoryId: inv.id,
          allocationPurpose: "COMMERCIAL_MARKETPLACE",
          allocatedGrams: requiredGrams,
          consumedGrams: BigInt(0),
          authorisationRef: listingCode,
          authorisedByUserId: actor.iamUserId,
          status: "ACTIVE",
        },
      });

      const listing = await tx.marketplaceListing.create({
        data: {
          listingCode,
          sellerId: seller.id,
          productId: inv.productId,
          warehouseId: inv.warehouseId,
          title: data.title,
          saleChannel: data.saleChannel,
          unitWeightGrams: BigInt(data.unitWeightGrams),
          unitPricePaise: BigInt(data.unitPricePaise),
          minOrderUnits: data.minOrderUnits,
          availableUnits: data.availableUnits,
          status: "PUBLISHED",
          createdByUserId: actor.iamUserId,
        },
      });

      await tx.marketplaceListingAllocation.create({
        data: {
          listingId: listing.id,
          stockAllocationId: stockAlloc.id,
          allocatedGrams: requiredGrams,
        },
      });

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "MARKETPLACE_SELLER",
          portalCode: "MARKETPLACE",
          actionType: "MARKETPLACE_LISTING_PUBLISHED",
          entityType: "marketplace_listings",
          entityId: listing.id,
          newState: {
            listingCode: listing.listingCode,
            inventoryId: inv.id,
            allocatedGrams: Number(requiredGrams),
            availableUnits: listing.availableUnits,
            unitPricePaise: Number(listing.unitPricePaise),
          },
        },
        tx,
      );

      return listing;
    });

    return NextResponse.json(
      {
        ok: true,
        listing: {
          id: created.id,
          listingCode: created.listingCode,
          availableUnits: created.availableUnits,
          unitPricePaise: Number(created.unitPricePaise),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleAuthError(error);
  }
}
