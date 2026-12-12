import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { handleAuthError } from "@/lib/auth/require-permission";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { getDb } from "@/lib/db";
import type { CanonicalRoleCode } from "@/lib/auth/roles";
import {
  computePayablePaise,
  createPayoutRequestSchema,
} from "@/lib/finance/validation";

const PAYOUT_INITIATE_ROLES: readonly CanonicalRoleCode[] = [
  "FINANCE_INITIATOR",
  "SUPERVISOR_ADMIN",
];

export async function POST(request: Request) {
  try {
    const actor = await requireAuthenticatedUser();
    if (
      actor.isTechAdminOnly ||
      !actor.roleCode ||
      !PAYOUT_INITIATE_ROLES.includes(actor.roleCode)
    ) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "Only Finance Initiators or Supervisors can initiate payout requests.",
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = createPayoutRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid payout request payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const db = getDb();
    const { entitlementId, payoutMethod, officialAltAuthRef, idempotencyKey } =
      parsed.data;

    const existingIdempotent = await db.financePayoutRequest.findUnique({
      where: { idempotencyKey },
      select: { id: true, payoutCode: true, status: true, amountPaise: true },
    });
    if (existingIdempotent) {
      return NextResponse.json({
        payoutRequest: {
          ...existingIdempotent,
          amountPaise: Number(existingIdempotent.amountPaise),
        },
        idempotentReplay: true,
      });
    }

    const entitlement = await db.financeCollectorEntitlement.findUnique({
      where: { id: entitlementId },
      include: {
        adjustments: { where: { status: "APPROVED" }, select: { deltaPaise: true } },
        payoutRequests: {
          where: { status: { in: ["INITIATED", "APPROVED", "DISBURSED", "CONFIRMED"] } },
          select: { id: true, status: true },
        },
      },
    });

    if (!entitlement) {
      return NextResponse.json({ error: "Entitlement not found." }, { status: 404 });
    }

    if (entitlement.payoutRequests.length > 0) {
      return NextResponse.json(
        { error: "An active or completed payout request already exists for this entitlement." },
        { status: 409 },
      );
    }

    const payablePaise = computePayablePaise(
      Number(entitlement.netEntitlementPaise),
      entitlement.adjustments.map((a) => Number(a.deltaPaise)),
    );

    if (payablePaise <= 0) {
      return NextResponse.json(
        { error: "Payable amount must be greater than zero." },
        { status: 400 },
      );
    }

    const payoutCode = `PAY-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

    const created = await db.$transaction(async (tx) => {
      const req = await tx.financePayoutRequest.create({
        data: {
          payoutCode,
          idempotencyKey,
          entitlementId: entitlement.id,
          collectorId: entitlement.collectorId,
          payoutMethod,
          officialAltAuthRef: officialAltAuthRef ?? null,
          amountPaise: BigInt(payablePaise),
          initiatedByUserId: actor.iamUserId,
          status: "INITIATED",
        },
        select: {
          id: true,
          payoutCode: true,
          status: true,
          amountPaise: true,
        },
      });

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "FINANCE_INITIATOR",
          portalCode: "OPERATIONS",
          actionType: "FINANCE_PAYOUT_INITIATED",
          entityType: "finance_payout_requests",
          entityId: req.id,
          newState: {
            payoutCode: req.payoutCode,
            amountPaise: payablePaise,
            payoutMethod,
          },
        },
        tx,
      );

      return req;
    });

    return NextResponse.json(
      {
        payoutRequest: {
          ...created,
          amountPaise: Number(created.amountPaise),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleAuthError(error);
  }
}
