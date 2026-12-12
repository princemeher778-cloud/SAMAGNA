import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError } from "@/lib/auth/require-permission";
import { updateOrderStatusSchema } from "@/lib/commerce/validation";

const FULFILMENT_TRANSITIONS: Record<string, string> = {
  CONFIRM: "CONFIRMED",
  PACK: "PACKED",
  DISPATCH: "DISPATCHED",
  DELIVER: "DELIVERED",
};

const VALID_FROM_STATUS: Record<string, string[]> = {
  CONFIRMED: ["PLACED"],
  PACKED: ["CONFIRMED"],
  DISPATCHED: ["PACKED"],
  DELIVERED: ["DISPATCHED"],
};

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requireAuthenticatedUser();
    const { id } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const parsed = updateOrderStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid status update." },
        { status: 400 },
      );
    }

    const { action, paymentReference, notes } = parsed.data;
    const db = getDb();

    const order = await db.marketplaceOrder.findUnique({
      where: { id },
      include: {
        buyer: { select: { userId: true } },
        seller: { select: { ownerUserId: true } },
        items: {
          include: {
            reservation: {
              select: { id: true, inventoryId: true, reservedGrams: true, status: true },
            },
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (action === "VERIFY_PAYMENT") {
      const isFinance =
        actor.permissions.has(PERMISSIONS.FINANCE_PAYOUT_APPROVE) ||
        actor.permissions.has(PERMISSIONS.FINANCE_PAYMENT_CONFIRM) ||
        actor.permissions.has(PERMISSIONS.FINANCE_ENTITLEMENT_CALCULATE) ||
        actor.roleCode === "SUPERVISOR_ADMIN" ||
        actor.roleCode === "SUPER_ADMIN";

      if (!isFinance) {
        throw new AuthError(
          403,
          "FORBIDDEN",
          "Only authorized finance or admin officers can verify order payments.",
        );
      }

      if (!paymentReference || paymentReference.length < 3) {
        return NextResponse.json(
          { error: "Payment reference is required to verify payment." },
          { status: 400 },
        );
      }

      if (order.paymentStatus === "PAID") {
        return NextResponse.json({ error: "Payment is already verified." }, { status: 409 });
      }

      await db.$transaction(async (tx) => {
        await tx.marketplaceOrder.update({
          where: { id: order.id },
          data: { paymentStatus: "PAID" },
        });
        await tx.marketplaceOrderStatusEvent.create({
          data: {
            orderId: order.id,
            fromStatus: order.orderStatus,
            toStatus: order.orderStatus,
            actorUserId: actor.iamUserId,
            notes: `Payment verified (Ref: ${paymentReference})${notes ? ` — ${notes}` : ""}`,
          },
        });
        await recordAuditLog(
          {
            actorUserId: actor.iamUserId,
            actorRoleCode: actor.roleCode ?? "FINANCE_APPROVER",
            portalCode: "MARKETPLACE",
            actionType: "ORDER_PAYMENT_VERIFIED",
            entityType: "marketplace_orders",
            entityId: order.id,
            previousState: { paymentStatus: order.paymentStatus },
            newState: { paymentStatus: "PAID", paymentReference },
          },
          tx,
        );
      });

      return NextResponse.json({ ok: true, paymentStatus: "PAID" });
    }

    if (action === "CANCEL") {
      const isBuyerOwner = order.buyer.userId === actor.iamUserId;
      const isAdminOrSeller =
        order.seller.ownerUserId === actor.iamUserId ||
        actor.permissions.has(PERMISSIONS.IAM_USERS_MANAGE) ||
        actor.roleCode === "SUPERVISOR_ADMIN";

      if (!isBuyerOwner && !isAdminOrSeller) {
        throw new AuthError(
          403,
          "FORBIDDEN",
          "You are not authorized to cancel this order.",
        );
      }

      if (!["PLACED", "CONFIRMED"].includes(order.orderStatus)) {
        return NextResponse.json(
          { error: `Cannot cancel order in ${order.orderStatus} status.` },
          { status: 409 },
        );
      }

      await db.$transaction(async (tx) => {
        const claimed = await tx.marketplaceOrder.updateMany({
          where: { id: order.id, orderStatus: { in: ["PLACED", "CONFIRMED"] } },
          data: { orderStatus: "CANCELLED" },
        });
        if (claimed.count !== 1) {
          throw new AuthError(409, "FORBIDDEN", "Order status changed concurrently.");
        }

        for (const item of order.items) {
          await tx.marketplaceListing.update({
            where: { id: item.listingId },
            data: { availableUnits: { increment: item.quantityUnits } },
          });
          if (item.reservation.status === "HELD") {
            await tx.warehouseStockReservation.update({
              where: { id: item.reservation.id },
              data: { status: "RELEASED" },
            });
            await tx.warehouseInventory.update({
              where: { id: item.reservation.inventoryId },
              data: { reservedGrams: { decrement: item.reservation.reservedGrams } },
            });
          }
        }

        await tx.marketplaceOrderStatusEvent.create({
          data: {
            orderId: order.id,
            fromStatus: order.orderStatus,
            toStatus: "CANCELLED",
            actorUserId: actor.iamUserId,
            notes: notes ?? "Order cancelled and stock reservation released.",
          },
        });

        await recordAuditLog(
          {
            actorUserId: actor.iamUserId,
            actorRoleCode: actor.roleCode ?? "MARKETPLACE_BUYER",
            portalCode: "MARKETPLACE",
            actionType: "MARKETPLACE_ORDER_CANCELLED",
            entityType: "marketplace_orders",
            entityId: order.id,
            previousState: { orderStatus: order.orderStatus },
            newState: { orderStatus: "CANCELLED" },
          },
          tx,
        );
      });

      return NextResponse.json({ ok: true, orderStatus: "CANCELLED" });
    }

    // Fulfilment transitions: CONFIRM, PACK, DISPATCH, DELIVER
    const isFulfilmentActor =
      order.seller.ownerUserId === actor.iamUserId ||
      actor.permissions.has(PERMISSIONS.WAREHOUSE_RECEIPT_CONFIRM) ||
      actor.permissions.has(PERMISSIONS.LOGISTICS_SHIPMENT_MANAGE) ||
      actor.permissions.has(PERMISSIONS.IAM_USERS_MANAGE) ||
      actor.roleCode === "SUPERVISOR_ADMIN";

    if (!isFulfilmentActor) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You are not authorized to advance order fulfilment.",
      );
    }

    const nextStatus = FULFILMENT_TRANSITIONS[action];
    const allowedFrom = VALID_FROM_STATUS[nextStatus] ?? [];
    if (!allowedFrom.includes(order.orderStatus)) {
      return NextResponse.json(
        { error: `Invalid transition from ${order.orderStatus} to ${nextStatus}.` },
        { status: 409 },
      );
    }

    if (nextStatus === "DISPATCHED" && order.paymentStatus !== "PAID") {
      return NextResponse.json(
        { error: "Cannot dispatch order before finance payment verification." },
        { status: 409 },
      );
    }

    await db.$transaction(async (tx) => {
      await tx.marketplaceOrder.update({
        where: { id: order.id },
        data: { orderStatus: nextStatus },
      });

      await tx.marketplaceOrderStatusEvent.create({
        data: {
          orderId: order.id,
          fromStatus: order.orderStatus,
          toStatus: nextStatus,
          actorUserId: actor.iamUserId,
          notes: notes ?? `Order advanced to ${nextStatus}`,
        },
      });

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "WAREHOUSE_MANAGER",
          portalCode: "MARKETPLACE",
          actionType: `MARKETPLACE_ORDER_${nextStatus}`,
          entityType: "marketplace_orders",
          entityId: order.id,
          previousState: { orderStatus: order.orderStatus },
          newState: { orderStatus: nextStatus },
        },
        tx,
      );
    });

    return NextResponse.json({ ok: true, orderStatus: nextStatus });
  } catch (error) {
    return handleAuthError(error);
  }
}
