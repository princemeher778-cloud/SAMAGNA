import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { type ScopeType } from "@/lib/auth/authorization";
import { rejectRoleRequestSchema } from "@/lib/auth/governance-validation";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError, requirePermission } from "@/lib/auth/require-permission";
import { canReviewerManageTargetScope } from "@/lib/auth/scope";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requirePermission(PERMISSIONS.IAM_USERS_MANAGE);
    const { id } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const parsed = rejectRoleRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid rejection payload.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const db = getDb();
    const existing = await db.iamRoleRequest.findUnique({
      where: { id },
      include: { requestedRole: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Role request not found." }, { status: 404 });
    }

    if (existing.userId === actor.iamUserId) {
      return NextResponse.json(
        { error: "You cannot reject your own role request.", code: "FORBIDDEN" },
        { status: 403 },
      );
    }

    if (existing.status !== "PENDING") {
      return NextResponse.json(
        { error: `Role request has already been processed (${existing.status}).` },
        { status: 409 },
      );
    }

    const scopeAllowed = await canReviewerManageTargetScope(
      actor,
      existing.requestedScopeType as ScopeType,
      existing.requestedScopeEntityId,
    );
    if (!scopeAllowed) {
      return NextResponse.json(
        { error: "You do not have authority over this request's scope.", code: "SCOPE_DENIED" },
        { status: 403 },
      );
    }

    const now = new Date();
    const updated = await db.$transaction(async (tx) => {
      const claim = await tx.iamRoleRequest.updateMany({
        where: { id, status: "PENDING" },
        data: {
          status: "REJECTED",
          reviewedByUserId: actor.iamUserId,
          reviewedAt: now,
          rejectionReason: parsed.data.rejectionReason,
          reviewerNotes: parsed.data.reviewerNotes ?? null,
        },
      });

      if (claim.count !== 1) return null;

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "SUPER_ADMIN",
          portalCode: "IAM",
          actionType: "ROLE_REQUEST_REJECTED",
          entityType: "iam_role_requests",
          entityId: existing.id,
          previousState: { status: "PENDING" },
          newState: {
            status: "REJECTED",
            targetUserId: existing.userId,
            requestedRoleCode: existing.requestedRole.roleCode,
            rejectionReason: parsed.data.rejectionReason,
          },
        },
        tx,
      );

      return tx.iamRoleRequest.findUnique({ where: { id } });
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Role request was already processed concurrently." },
        { status: 409 },
      );
    }

    return NextResponse.json({ ok: true, request: updated });
  } catch (error) {
    return handleAuthError(error);
  }
}
