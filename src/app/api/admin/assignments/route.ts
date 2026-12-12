import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError, requirePermission } from "@/lib/auth/require-permission";

export async function GET(request: NextRequest) {
  try {
    await requirePermission(PERMISSIONS.IAM_USERS_MANAGE);
    const db = getDb();

    const query = request.nextUrl.searchParams.get("q")?.trim();
    const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") ?? "1") || 1);
    const limit = Math.min(50, Math.max(1, Number(request.nextUrl.searchParams.get("limit") ?? "20") || 20));
    const skip = (page - 1) * limit;

    const where = {
      identityType: "HUMAN",
      ...(query
        ? {
            OR: [
              { fullName: { contains: query, mode: "insensitive" as const } },
              { email: { contains: query, mode: "insensitive" as const } },
              { userCode: { contains: query, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [users, total] = await Promise.all([
      db.iamUser.findMany({
        where,
        select: {
          id: true,
          userCode: true,
          fullName: true,
          email: true,
          accountStatus: true,
          lastLoginAt: true,
          createdAt: true,
          roleAssignments: {
            where: { isActive: true, revokedAt: null },
            include: {
              role: { select: { roleCode: true, displayName: true } },
              scopes: {
                where: { isActive: true },
                select: { id: true, scopeType: true, scopeEntityId: true },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      db.iamUser.count({ where }),
    ]);

    return NextResponse.json({
      items: users,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
