import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { type ScopeType } from "@/lib/auth/authorization";
import { approveRoleRequestSchema } from "@/lib/auth/governance-validation";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError, requirePermission } from "@/lib/auth/require-permission";
import { isServiceRole, resolveCanonicalRoleCode } from "@/lib/auth/roles";
import { canReviewerManageTargetScope } from "@/lib/auth/scope";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requirePermission(PERMISSIONS.IAM_USERS_MANAGE);
    const { id } = await context.params;

    let body: unknown = {};
    try {
      const text = await request.text();
      if (text) body = JSON.parse(text);
    } catch {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const parsed = approveRoleRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid approval payload." },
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
        { error: "You cannot approve your own role request.", code: "FORBIDDEN" },
        { status: 403 },
      );
    }

    if (existing.status !== "PENDING") {
      return NextResponse.json(
        { error: `Role request has already been processed (${existing.status}).` },
        { status: 409 },
      );
    }

    const canonicalRole = resolveCanonicalRoleCode(existing.requestedRole.roleCode);
    if (
      !canonicalRole ||
      isServiceRole(canonicalRole) ||
      !existing.requestedRole.isActive
    ) {
      return NextResponse.json(
        { error: "Requested role is inactive or cannot be assigned to a human user." },
        { status: 400 },
      );
    }

    const targetScopeType = (parsed.data.scopeType ?? existing.requestedScopeType) as ScopeType;
    const targetScopeEntityId =
      parsed.data.scopeEntityId !== undefined
        ? parsed.data.scopeEntityId
        : existing.requestedScopeEntityId;

    const scopeAllowed = await canReviewerManageTargetScope(
      actor,
      targetScopeType,
      targetScopeEntityId,
    );
    if (!scopeAllowed) {
      return NextResponse.json(
        {
          error: "You do not have authority over the requested geographical or community scope.",
          code: "SCOPE_DENIED",
        },
        { status: 403 },
      );
    }

    const now = new Date();
    const result = await db.$transaction(async (tx) => {
      const claim = await tx.iamRoleRequest.updateMany({
        where: { id, status: "PENDING" },
        data: {
          status: "APPROVED",
          reviewedByUserId: actor.iamUserId,
          reviewedAt: now,
          reviewerNotes: parsed.data.reviewerNotes ?? null,
        },
      });

      if (claim.count !== 1) {
        return null;
      }

      const previousActive = await tx.iamUserRoleAssignment.findFirst({
        where: { userId: existing.userId, isActive: true },
        select: { id: true, roleId: true },
      });

      if (previousActive) {
        await tx.iamUserRoleAssignment.update({
          where: { id: previousActive.id },
          data: {
            isActive: false,
            revokedAt: now,
            revokedByUserId: actor.iamUserId,
            revocationReason: `Replaced by approved role request ${existing.requestCode}`,
          },
        });
      }

      const assignment = await tx.iamUserRoleAssignment.create({
        data: {
          userId: existing.userId,
          roleId: existing.requestedRoleId,
          isActive: true,
          validFrom: now,
          assignmentReason: `Approved onboarding request ${existing.requestCode}`,
          assignedByUserId: actor.iamUserId,
          previousAssignmentId: previousActive?.id ?? null,
        },
      });

      if (targetScopeEntityId) {
        await tx.iamUserAssignmentScope.create({
          data: {
            assignmentId: assignment.id,
            scopeType: targetScopeType,
            scopeEntityId: targetScopeEntityId,
            isActive: true,
            validFrom: now,
            createdByUserId: actor.iamUserId,
          },
        });
      }

      const updatedRequest = await tx.iamRoleRequest.update({
        where: { id },
        data: { resultingAssignmentId: assignment.id },
      });

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "SUPER_ADMIN",
          portalCode: "IAM",
          actionType: "ROLE_REQUEST_APPROVED",
          entityType: "iam_role_requests",
          entityId: existing.id,
          previousState: { status: "PENDING" },
          newState: {
            status: "APPROVED",
            targetUserId: existing.userId,
            assignedRoleCode: canonicalRole,
            assignmentId: assignment.id,
            scopeType: targetScopeType,
            scopeEntityId: targetScopeEntityId,
          },
        },
        tx,
      );

      return { request: updatedRequest, assignment };
    });

    if (!result) {
      return NextResponse.json(
        { error: "Role request was already processed concurrently." },
        { status: 409 },
      );
    }

    return NextResponse.json({
      ok: true,
      request: result.request,
      assignment: result.assignment,
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
