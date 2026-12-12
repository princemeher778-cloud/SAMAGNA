import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { requireAuthenticatedUser } from "@/lib/auth/authorization";
import { createRoleRequestSchema } from "@/lib/auth/governance-validation";
import { handleAuthError } from "@/lib/auth/require-permission";
import { isServiceRole, resolveCanonicalRoleCode } from "@/lib/auth/roles";

export async function GET() {
  try {
    const actor = await requireAuthenticatedUser();
    const db = getDb();

    const [requests, roles, communities, districts] = await Promise.all([
      db.iamRoleRequest.findMany({
        where: { userId: actor.iamUserId },
        include: {
          requestedRole: {
            select: { roleCode: true, displayName: true, registrationMode: true },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      db.iamRole.findMany({
        where: { isActive: true, identityKind: "HUMAN" },
        select: {
          id: true,
          roleCode: true,
          displayName: true,
          description: true,
          registrationMode: true,
        },
        orderBy: { roleCode: "asc" },
      }),
      db.geoCommunity.findMany({
        where: { isActive: true },
        select: { id: true, communityCode: true, villageNameEn: true, gramPanchayat: true },
        orderBy: { villageNameEn: "asc" },
        take: 100,
      }),
      db.geoDistrict.findMany({
        where: { isActive: true },
        select: { id: true, districtCode: true, nameEn: true },
        orderBy: { nameEn: "asc" },
      }),
    ]);

    return NextResponse.json({
      requests,
      roles,
      communities,
      districts,
      currentRoleCode: actor.roleCode,
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await requireAuthenticatedUser();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const parsed = createRoleRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid role request.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const canonicalRole = resolveCanonicalRoleCode(parsed.data.requestedRole);
    if (!canonicalRole || isServiceRole(canonicalRole)) {
      return NextResponse.json(
        { error: "Requested role is unknown or not eligible for human assignment." },
        { status: 400 },
      );
    }

    const db = getDb();
    const roleRecord = await db.iamRole.findUnique({
      where: { roleCode: canonicalRole },
    });

    if (!roleRecord || !roleRecord.isActive || roleRecord.identityKind !== "HUMAN") {
      return NextResponse.json(
        { error: "Requested role is not active or cannot be requested." },
        { status: 400 },
      );
    }

    const existingPending = await db.iamRoleRequest.findFirst({
      where: {
        userId: actor.iamUserId,
        requestedRoleId: roleRecord.id,
        status: "PENDING",
      },
    });

    if (existingPending) {
      return NextResponse.json(
        { error: "You already have a pending request for this role." },
        { status: 409 },
      );
    }

    const requestCode = `REQ-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;

    const created = await db.$transaction(async (tx) => {
      const reqRow = await tx.iamRoleRequest.create({
        data: {
          requestCode,
          userId: actor.iamUserId,
          requestedRoleId: roleRecord.id,
          requestedScopeType: parsed.data.scopeType,
          requestedScopeEntityId: parsed.data.scopeEntityId ?? null,
          communityCategory: parsed.data.communityCategory ?? null,
          organisationName: parsed.data.organisationName ?? null,
          justification: parsed.data.justification,
          status: "PENDING",
        },
        include: {
          requestedRole: {
            select: { roleCode: true, displayName: true },
          },
        },
      });

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "UNASSIGNED",
          portalCode: "IAM",
          actionType: "ROLE_REQUEST_CREATED",
          entityType: "iam_role_requests",
          entityId: reqRow.id,
          newState: {
            requestCode: reqRow.requestCode,
            requestedRoleCode: canonicalRole,
            requestedScopeType: reqRow.requestedScopeType,
            requestedScopeEntityId: reqRow.requestedScopeEntityId,
            status: "PENDING",
          },
        },
        tx,
      );

      return reqRow;
    });

    return NextResponse.json({ ok: true, request: created }, { status: 201 });
  } catch (error) {
    return handleAuthError(error);
  }
}
