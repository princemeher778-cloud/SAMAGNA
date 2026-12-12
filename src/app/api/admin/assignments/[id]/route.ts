import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { updateAccountStatusSchema } from "@/lib/auth/governance-validation";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError, requirePermission } from "@/lib/auth/require-permission";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requirePermission(PERMISSIONS.IAM_USERS_MANAGE);
    const { id: targetUserId } = await context.params;

    if (targetUserId === actor.iamUserId) {
      return NextResponse.json(
        { error: "Administrators cannot suspend or deactivate their own account." },
        { status: 403 },
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const parsed = updateAccountStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid status update." },
        { status: 400 },
      );
    }

    const db = getDb();
    const target = await db.iamUser.findUnique({
      where: { id: targetUserId },
      select: { id: true, accountStatus: true, email: true, userCode: true },
    });

    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const updated = await db.$transaction(async (tx) => {
      const user = await tx.iamUser.update({
        where: { id: targetUserId },
        data: { accountStatus: parsed.data.accountStatus },
        select: { id: true, userCode: true, fullName: true, email: true, accountStatus: true },
      });

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "SUPER_ADMIN",
          portalCode: "IAM",
          actionType: "USER_ACCOUNT_STATUS_CHANGED",
          entityType: "iam_users",
          entityId: targetUserId,
          previousState: { accountStatus: target.accountStatus },
          newState: {
            accountStatus: parsed.data.accountStatus,
            reason: parsed.data.reason,
          },
        },
        tx,
      );

      return user;
    });

    return NextResponse.json({ ok: true, user: updated });
  } catch (error) {
    return handleAuthError(error);
  }
}
