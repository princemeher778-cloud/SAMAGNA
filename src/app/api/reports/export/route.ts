import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import type { CanonicalRoleCode } from "@/lib/auth/roles";
import { handleAuthError } from "@/lib/auth/require-permission";
import { toCsv } from "@/lib/reports/aggregations";
import { exportQuerySchema } from "@/lib/reports/validation";

const ALLOWED_EXPORT_ROLES: readonly CanonicalRoleCode[] = [
  "AUDIT_REVIEWER",
  "SUPERVISOR_ADMIN",
  "SUPER_ADMIN",
  "FINANCE_APPROVER",
];

export async function GET(request: NextRequest) {
  try {
    const actor = await requireAuthenticatedUser();
    if (!actor.roleCode || !ALLOWED_EXPORT_ROLES.includes(actor.roleCode)) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to export compliance datasets.",
      );
    }

    const parsed = exportQuerySchema.safeParse({
      type: request.nextUrl.searchParams.get("type") ?? "batches",
      format: request.nextUrl.searchParams.get("format") ?? "json",
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid export query." },
        { status: 400 },
      );
    }

    const { type, format } = parsed.data;
    const db = getDb();

    let headers: string[] = [];
    let rows: Array<Record<string, unknown>> = [];

    if (type === "batches") {
      const batches = await db.produceBatch.findMany({
        include: {
          product: { select: { productCode: true, nameEn: true } },
          centre: { select: { centreCode: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 1000,
      });
      headers = [
        "batchCode",
        "productCode",
        "productName",
        "centreCode",
        "totalNetGrams",
        "totalBags",
        "status",
        "createdAt",
      ];
      rows = batches.map((b) => ({
        batchCode: b.batchCode,
        productCode: b.product.productCode,
        productName: b.product.nameEn,
        centreCode: b.centre.centreCode,
        totalNetGrams: Number(b.totalNetGrams),
        totalBags: b.totalBags,
        status: b.status,
        createdAt: b.createdAt.toISOString(),
      }));
    } else if (type === "collections") {
      const collections = await db.produceCollection.findMany({
        include: {
          centre: { select: { centreCode: true } },
          collector: { select: { collectorCode: true } },
        },
        orderBy: { submittedAt: "desc" },
        take: 1000,
      });
      headers = [
        "collectionCode",
        "centreCode",
        "collectorCode",
        "submissionMode",
        "status",
        "submittedAt",
      ];
      rows = collections.map((c) => ({
        collectionCode: c.collectionCode,
        centreCode: c.centre.centreCode,
        collectorCode: c.collector.collectorCode,
        submissionMode: c.submissionMode,
        status: c.status,
        submittedAt: c.submittedAt.toISOString(),
      }));
    } else if (type === "inventory") {
      const inv = await db.warehouseInventory.findMany({
        include: {
          warehouse: { select: { warehouseCode: true } },
          batch: { select: { batchCode: true } },
          product: { select: { productCode: true } },
        },
        orderBy: { updatedAt: "desc" },
        take: 1000,
      });
      headers = [
        "warehouseCode",
        "batchCode",
        "productCode",
        "gradeCode",
        "onHandGrams",
        "allocatedGrams",
        "reservedGrams",
        "status",
      ];
      rows = inv.map((i) => ({
        warehouseCode: i.warehouse.warehouseCode,
        batchCode: i.batch.batchCode,
        productCode: i.product.productCode,
        gradeCode: i.gradeCode,
        onHandGrams: Number(i.onHandGrams),
        allocatedGrams: Number(i.allocatedGrams),
        reservedGrams: Number(i.reservedGrams),
        status: i.status,
      }));
    } else {
      const logs = await db.auditLog.findMany({
        orderBy: { occurredAt: "desc" },
        take: 1000,
      });
      headers = [
        "occurredAt",
        "actorRoleCode",
        "portalCode",
        "actionType",
        "entityType",
        "eventHash",
      ];
      rows = logs.map((l) => ({
        occurredAt: l.occurredAt.toISOString(),
        actorRoleCode: l.actorRoleCode,
        portalCode: l.portalCode,
        actionType: l.actionType,
        entityType: l.entityType,
        eventHash: l.eventHash,
      }));
    }

    await recordAuditLog({
      actorUserId: actor.iamUserId,
      actorRoleCode: actor.roleCode,
      portalCode: "AI_AUDIT_ADMIN",
      actionType: "COMPLIANCE_EXPORT_GENERATED",
      entityType: type,
      newState: { format, rowCount: rows.length },
    });

    if (format === "csv") {
      const csv = toCsv(headers, rows);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="samagna-${type}.csv"`,
        },
      });
    }

    return NextResponse.json({ type, count: rows.length, rows });
  } catch (error) {
    return handleAuthError(error);
  }
}
