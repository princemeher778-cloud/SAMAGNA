import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { handleAuthError } from "@/lib/auth/require-permission";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { getDb } from "@/lib/db";
import type { CanonicalRoleCode } from "@/lib/auth/roles";
import { approvePayoutSchema } from "@/lib/finance/validation";

const PAYOUT_APPROVE_ROLES: readonly CanonicalRoleCode[] = [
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
      !PAYOUT_APPROVE_ROLES.includes(actor.roleCode)
    ) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "Only an authorised Finance Approver or Supervisor Admin can approve payouts.",
      );
    }

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: "Invalid payout ID." }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    const parsed = approvePayoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid approval payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const db = getDb();
    const payout = await db.financePayoutRequest.findUnique({
      where: { id },
      select: {
        id: true,
        payoutCode: true,
        initiatedByUserId: true,
        status: true,
        amountPaise: true,
      },
    });

    if (!payout) {
      return NextResponse.json({ error: "Payout request not found." }, { status: 404 });
    }

    // Strict Maker-Checker enforcement
    if (payout.initiatedByUserId === actor.iamUserId) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "Maker-checker violation: you cannot approve or reject a payout request you initiated.",
      );
    }

    if (payout.status !== "INITIATED") {
      return NextResponse.json(
        { error: `Payout ${payout.payoutCode} is ${payout.status} and cannot be decided again.` },
        { status: 409 },
      );
    }

    const nextStatus = parsed.data.decision === "APPROVED" ? "APPROVED" : "REJECTED";

    const updated = await db.$transaction(async (tx) => {
      const claim = await tx.financePayoutRequest.updateMany({
        where: { id: payout.id, status: "INITIATED" },
        data: { status: nextStatus },
      });
      if (claim.count === 0) {
        return "CONFLICT" as const;
      }

      await tx.financePayoutApproval.create({
        data: {
          payoutRequestId: payout.id,
          approverUserId: actor.iamUserId,
          decision: parsed.data.decision,
          remarks: parsed.data.remarks ?? null,
        },
      });

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "FINANCE_APPROVER",
          portalCode: "OPERATIONS",
          actionType: `FINANCE_PAYOUT_${parsed.data.decision}`,
          entityType: "finance_payout_requests",
          entityId: payout.id,
          previousState: { status: payout.status },
          newState: { status: nextStatus, remarks: parsed.data.remarks ?? null },
        },
        tx,
      );

      return { id: payout.id, payoutCode: payout.payoutCode, status: nextStatus };
    });

    if (updated === "CONFLICT") {
      return NextResponse.json(
        { error: "Payout request was already decided concurrently." },
        { status: 409 },
      );
    }

    return NextResponse.json({ payoutRequest: updated });
  } catch (error) {
    return handleAuthError(error);
  }
}
