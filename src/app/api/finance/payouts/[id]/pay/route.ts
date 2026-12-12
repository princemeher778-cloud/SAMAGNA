import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { handleAuthError } from "@/lib/auth/require-permission";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { getDb } from "@/lib/db";
import type { CanonicalRoleCode } from "@/lib/auth/roles";
import { recordPaymentSchema } from "@/lib/finance/validation";

const PAYOUT_PAY_ROLES: readonly CanonicalRoleCode[] = [
  "FINANCE_APPROVER",
  "SUPERVISOR_ADMIN",
];

const uuidSchema = z.string().uuid();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requireAuthenticatedUser();
    if (
      actor.isTechAdminOnly ||
      !actor.roleCode ||
      !PAYOUT_PAY_ROLES.includes(actor.roleCode)
    ) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "Only an authorised Finance Approver or Supervisor Admin can record payment confirmation.",
      );
    }

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: "Invalid payout ID." }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    const parsed = recordPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid payment confirmation payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const db = getDb();
    const { paymentRail, externalUtrRef, idempotencyKey } = parsed.data;

    const existingIdempotent = await db.financePaymentRecord.findUnique({
      where: { idempotencyKey },
      select: { id: true, paymentRef: true, status: true, externalUtrRef: true },
    });
    if (existingIdempotent) {
      return NextResponse.json({
        paymentRecord: existingIdempotent,
        idempotentReplay: true,
      });
    }

    const payout = await db.financePayoutRequest.findUnique({
      where: { id },
      select: {
        id: true,
        payoutCode: true,
        entitlementId: true,
        amountPaise: true,
        status: true,
      },
    });

    if (!payout) {
      return NextResponse.json({ error: "Payout request not found." }, { status: 404 });
    }

    if (payout.status !== "APPROVED") {
      return NextResponse.json(
        { error: `Payout ${payout.payoutCode} must be APPROVED before recording payment (currently ${payout.status}).` },
        { status: 409 },
      );
    }

    const paymentRef = `TXN-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    const now = new Date();

    const paymentRecord = await db.$transaction(async (tx) => {
      const claim = await tx.financePayoutRequest.updateMany({
        where: { id: payout.id, status: "APPROVED" },
        data: { status: "CONFIRMED" },
      });
      if (claim.count === 0) {
        return "CONFLICT" as const;
      }

      const record = await tx.financePaymentRecord.create({
        data: {
          paymentRef,
          idempotencyKey,
          payoutRequestId: payout.id,
          amountPaise: payout.amountPaise,
          paymentRail,
          externalUtrRef,
          status: "CONFIRMED",
          confirmedByUserId: actor.iamUserId,
          confirmedAt: now,
        },
        select: {
          id: true,
          paymentRef: true,
          paymentRail: true,
          externalUtrRef: true,
          status: true,
          amountPaise: true,
          confirmedAt: true,
        },
      });

      await tx.financeCollectorEntitlement.update({
        where: { id: payout.entitlementId },
        data: { paymentStatus: "PAID" },
      });

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "FINANCE_APPROVER",
          portalCode: "OPERATIONS",
          actionType: "FINANCE_PAYMENT_CONFIRMED",
          entityType: "finance_payment_records",
          entityId: record.id,
          previousState: { payoutStatus: "APPROVED" },
          newState: {
            payoutStatus: "CONFIRMED",
            paymentRef: record.paymentRef,
            paymentRail,
            externalUtrRef,
            amountPaise: Number(payout.amountPaise),
          },
        },
        tx,
      );

      return record;
    });

    if (paymentRecord === "CONFLICT") {
      return NextResponse.json(
        { error: "Payout payment was already recorded concurrently." },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        paymentRecord: {
          ...paymentRecord,
          amountPaise: Number(paymentRecord.amountPaise),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleAuthError(error);
  }
}
