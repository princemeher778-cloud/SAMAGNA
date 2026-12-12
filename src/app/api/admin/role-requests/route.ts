import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError, requirePermission } from "@/lib/auth/require-permission";
import { getScopeIds, hasStateWideScope } from "@/lib/auth/scope";

export async function GET(request: NextRequest) {
  try {
    const actor = await requirePermission(PERMISSIONS.IAM_USERS_MANAGE);
    const db = getDb();

    const status = request.nextUrl.searchParams.get("status");
    const query = request.nextUrl.searchParams.get("q")?.trim();
    const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") ?? "1") || 1);
    const limit = Math.min(50, Math.max(1, Number(request.nextUrl.searchParams.get("limit") ?? "20") || 20));
    const skip = (page - 1) * limit;

    const isGlobalAdmin =
      hasStateWideScope(actor) || actor.roleCode === "SUPER_ADMIN";

    const allowedCommunityIds = getScopeIds(actor, "COMMUNITY");

    const where = {
      ...(status && status !== "ALL" ? { status } : {}),
      ...(query
        ? {
            OR: [
              { requestCode: { contains: query, mode: "insensitive" as const } },
              { applicant: { fullName: { contains: query, mode: "insensitive" as const } } },
              { applicant: { email: { contains: query, mode: "insensitive" as const } } },
            ],
          }
        : {}),
      ...(!isGlobalAdmin
        ? allowedCommunityIds.length > 0
          ? {
              requestedScopeType: "COMMUNITY",
              requestedScopeEntityId: { in: allowedCommunityIds },
            }
          : { id: "00000000-0000-0000-0000-000000000000" }
        : {}),
    };

    const [items, total] = await Promise.all([
      db.iamRoleRequest.findMany({
        where,
        include: {
          applicant: {
            select: { id: true, userCode: true, fullName: true, email: true, accountStatus: true },
          },
          requestedRole: {
            select: { id: true, roleCode: true, displayName: true, registrationMode: true },
          },
          reviewer: {
            select: { id: true, fullName: true, userCode: true },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      db.iamRoleRequest.count({ where }),
    ]);

    return NextResponse.json({
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
