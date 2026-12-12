import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError } from "@/lib/auth/require-permission";
import { calculateOrderTotalsPaise } from "@/lib/commerce/pricing";
import { placeOrderSchema } from "@/lib/commerce/validation";

export async function GET() {
  try {
    const actor = await requireAuthenticatedUser();
    const db = getDb();

    const isFinanceOrAdmin =
      actor.permissions.has(PERMISSIONS.FINANCE_PAYOUT_APPROVE) ||
      actor.permissions.has(PERMISSIONS.FINANCE_ENTITLEMENT_CALCULATE) ||
      actor.permissions.has(PERMISSIONS.WAREHOUSE_RECEIPT_CONFIRM) ||
      actor.permissions.has(PERMISSIONS.IAM_USERS_MANAGE);

    const where = isFinanceOrAdmin
      ? {}
      : actor.roleCode === "MARKETPLACE_SELLER"
        ? { seller: { ownerUserId: actor.iamUserId } }
        : { buyer: { userId: actor.iamUserId } };

    const orders = await db.marketplaceOrder.findMany({
      where,
      include: {
        buyer: { select: { id: true, buyerCode: true, buyerType: true, businessName: true } },
        seller: { select: { id: true, sellerCode: true } },
        items: {
          include: {
            listing: { select: { id: true, listingCode: true, title: true } },
          },
        },
        statusEvents: {
          orderBy: { occurredAt: "asc" },
        },
      },
      orderBy: { placedAt: "desc" },
      take: 100,
    });

    return NextResponse.json({
      items: orders.map((o) => ({
        id: o.id,
        orderCode: o.orderCode,
        orderChannel: o.orderChannel,
        subtotalPaise: Number(o.subtotalPaise),
        shippingPaise: Number(o.shippingPaise),
        totalPaise: Number(o.totalPaise),
        paymentStatus: o.paymentStatus,
        orderStatus: o.orderStatus,
        placedAt: o.placedAt.toISOString(),
        buyer: o.buyer,
        seller: o.seller,
        items: o.items.map((it) => ({
          id: it.id,
          listingId: it.listingId,
          title: it.listing.title,
          listingCode: it.listing.listingCode,
          quantityUnits: it.quantityUnits,
          unitPricePaise: Number(it.unitPricePaise),
          lineTotalPaise: Number(it.lineTotalPaise),
        })),
        statusEvents: o.statusEvents.map((ev) => ({
          id: ev.id,
          fromStatus: ev.fromStatus,
          toStatus: ev.toStatus,
          notes: ev.notes,
          occurredAt: ev.occurredAt.toISOString(),
        })),
      })),
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await requireAuthenticatedUser();
    const canOrder =
      actor.permissions.has(PERMISSIONS.MARKETPLACE_ORDER_PLACE) ||
      actor.permissions.has(PERMISSIONS.IAM_USERS_MANAGE);

    if (!canOrder) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to place marketplace orders.",
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const parsed = placeOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid order payload.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const db = getDb();

    const existingOrder = await db.marketplaceOrder.findUnique({
      where: { idempotencyKey: data.idempotencyKey },
      select: { id: true, orderCode: true, totalPaise: true, paymentStatus: true, orderStatus: true },
    });
    if (existingOrder) {
      return NextResponse.json({
        ok: true,
        deduplicated: true,
        order: {
          ...existingOrder,
          totalPaise: Number(existingOrder.totalPaise),
        },
      });
    }

    const listing = await db.marketplaceListing.findUnique({
      where: { id: data.listingId },
      include: {
        allocations: {
          include: {
            stockAllocation: { select: { id: true, inventoryId: true } },
          },
          take: 1,
        },
      },
    });

    if (!listing || listing.status !== "PUBLISHED") {
      return NextResponse.json(
        { error: "Listing is not published or unavailable." },
        { status: 404 },
      );
    }

    if (data.quantityUnits < listing.minOrderUnits) {
      return NextResponse.json(
        { error: `Minimum order quantity is ${listing.minOrderUnits} unit(s).` },
        { status: 400 },
      );
    }

    if (listing.availableUnits < data.quantityUnits) {
      return NextResponse.json(
        {
          error: `Insufficient stock: only ${listing.availableUnits} unit(s) available.`,
        },
        { status: 409 },
      );
    }

    const alloc = listing.allocations[0]?.stockAllocation;
    if (!alloc) {
      return NextResponse.json(
        { error: "Listing has no active warehouse stock allocation." },
        { status: 409 },
      );
    }

    const pricing = calculateOrderTotalsPaise([
      { quantityUnits: data.quantityUnits, unitPricePaise: listing.unitPricePaise },
    ]);
    const reservedGrams = listing.unitWeightGrams * BigInt(data.quantityUnits);
    const orderCode = `ORD-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;

    const created = await db.$transaction(async (tx) => {
      // Atomic stock decrement preventing overselling under concurrent orders
      const claimedListing = await tx.marketplaceListing.updateMany({
        where: {
          id: listing.id,
          status: "PUBLISHED",
          availableUnits: { gte: data.quantityUnits },
        },
        data: {
          availableUnits: { decrement: data.quantityUnits },
        },
      });
      if (claimedListing.count !== 1) {
        throw new AuthError(
          409,
          "FORBIDDEN",
          "Requested quantity is no longer available due to a concurrent order.",
        );
      }

      let buyer = await tx.marketplaceBuyer.findUnique({
        where: { userId: actor.iamUserId },
      });
      if (!buyer) {
        buyer = await tx.marketplaceBuyer.create({
          data: {
            buyerCode: `BUY-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`,
            userId: actor.iamUserId,
            buyerType: data.orderType,
            businessName: data.businessName ?? null,
            verificationStatus: "ACTIVE",
            isActive: true,
          },
        });
      }

      const reservation = await tx.warehouseStockReservation.create({
        data: {
          idempotencyKey: `${data.idempotencyKey}:res`,
          inventoryId: alloc.inventoryId,
          allocationId: alloc.id,
          reservedGrams,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          status: "HELD",
          createdByUserId: actor.iamUserId,
        },
      });

      await tx.warehouseInventory.update({
        where: { id: alloc.inventoryId },
        data: { reservedGrams: { increment: reservedGrams } },
      });

      const order = await tx.marketplaceOrder.create({
        data: {
          orderCode,
          idempotencyKey: data.idempotencyKey,
          buyerId: buyer.id,
          sellerId: listing.sellerId,
          orderChannel: "SAMAGNA_PLATFORM",
          subtotalPaise: pricing.subtotalPaise,
          shippingPaise: pricing.shippingPaise,
          totalPaise: pricing.totalPaise,
          paymentStatus: "PENDING",
          orderStatus: "PLACED",
        },
      });

      await tx.marketplaceOrderItem.create({
        data: {
          orderId: order.id,
          listingId: listing.id,
          reservationId: reservation.id,
          quantityUnits: data.quantityUnits,
          unitPricePaise: listing.unitPricePaise,
          lineTotalPaise: pricing.subtotalPaise,
        },
      });

      await tx.marketplaceOrderStatusEvent.create({
        data: {
          orderId: order.id,
          fromStatus: null,
          toStatus: "PLACED",
          actorUserId: actor.iamUserId,
          notes: data.rfqNotes
            ? `${data.orderType} Order/RFQ: ${data.rfqNotes}`
            : `${data.orderType} order placed (Payment Pending Finance Verification)`,
        },
      });

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "MARKETPLACE_BUYER",
          portalCode: "MARKETPLACE",
          actionType: "MARKETPLACE_ORDER_PLACED",
          entityType: "marketplace_orders",
          entityId: order.id,
          newState: {
            orderCode: order.orderCode,
            listingId: listing.id,
            quantityUnits: data.quantityUnits,
            totalPaise: Number(pricing.totalPaise),
            paymentStatus: "PENDING",
            orderStatus: "PLACED",
          },
        },
        tx,
      );

      return order;
    });

    return NextResponse.json(
      {
        ok: true,
        order: {
          id: created.id,
          orderCode: created.orderCode,
          subtotalPaise: Number(created.subtotalPaise),
          totalPaise: Number(created.totalPaise),
          paymentStatus: created.paymentStatus,
          orderStatus: created.orderStatus,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleAuthError(error);
  }
}
