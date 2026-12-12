import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError, requirePermission } from "@/lib/auth/require-permission";

export async function GET(request: NextRequest) {
  try {
    await requirePermission(PERMISSIONS.AUDIT_LOGS_READ);
    const db = getDb();

    const entityType = request.nextUrl.searchParams.get("entityType")?.trim();
    const actionType = request.nextUrl.searchParams.get("actionType")?.trim();
    const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") ?? "1") || 1);
    const limit = Math.min(50, Math.max(1, Number(request.nextUrl.searchParams.get("limit") ?? "25") || 25));
    const skip = (page - 1) * limit;

    const where = {
      ...(entityType ? { entityType } : {}),
      ...(actionType ? { actionType } : {}),
    };

    const [items, total] = await Promise.all([
      db.auditLog.findMany({
        where,
        orderBy: { occurredAt: "desc" },
        skip,
        take: limit,
      }),
      db.auditLog.count({ where }),
    ]);

    return NextResponse.json({
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
