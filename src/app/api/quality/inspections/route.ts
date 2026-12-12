import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { handleAuthError } from "@/lib/auth/require-permission";
import { getScopeIds, hasStateWideScope } from "@/lib/auth/scope";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { getDb } from "@/lib/db";
import type { CanonicalRoleCode } from "@/lib/auth/roles";
import { createQualityInspectionSchema } from "@/lib/quality/validation";

const QC_READ_ROLES: readonly CanonicalRoleCode[] = [
  "QUALITY_INSPECTOR",
  "SUPERVISOR_ADMIN",
  "SUPER_ADMIN",
  "AUDIT_REVIEWER",
  "COLLECTION_MANAGER",
  "WAREHOUSE_MANAGER",
];

const QC_WRITE_ROLES: readonly CanonicalRoleCode[] = [
  "QUALITY_INSPECTOR",
  "SUPERVISOR_ADMIN",
  "SUPER_ADMIN",
];

export async function GET() {
  try {
    const actor = await requireAuthenticatedUser();
    if (!actor.roleCode || !QC_READ_ROLES.includes(actor.roleCode)) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to view quality inspections.",
      );
    }

    const db = getDb();
    const isGlobal =
      hasStateWideScope(actor) || actor.roleCode === "SUPER_ADMIN";
    const centreIds = getScopeIds(actor, "COLLECTION_CENTRE");
    const warehouseIds = getScopeIds(actor, "WAREHOUSE");

    const batchScopeFilter = isGlobal
      ? {}
      : {
          OR: [
            ...(centreIds.length > 0 ? [{ centreId: { in: centreIds } }] : []),
            ...(warehouseIds.length > 0
              ? [{ destinationWarehouseId: { in: warehouseIds } }]
              : []),
          ],
        };

    const [pendingBatches, inspections, standards] = await Promise.all([
      db.produceBatch.findMany({
        where: {
          status: "READY_FOR_QC",
          ...batchScopeFilter,
        },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          id: true,
          batchCode: true,
          totalNetGrams: true,
          totalBags: true,
          status: true,
          createdAt: true,
          product: { select: { id: true, nameEn: true, productCode: true } },
          centre: { select: { id: true, nameEn: true, centreCode: true } },
        },
      }),
      db.qualityInspection.findMany({
        where: isGlobal
          ? {}
          : {
              OR: [
                ...(centreIds.length > 0 ? [{ centreId: { in: centreIds } }] : []),
                ...(warehouseIds.length > 0
                  ? [{ warehouseId: { in: warehouseIds } }]
                  : []),
              ],
            },
        orderBy: { inspectedAt: "desc" },
        take: 50,
        select: {
          id: true,
          inspectionCode: true,
          inspectionStage: true,
          overallGrade: true,
          status: true,
          inspectedAt: true,
          batch: {
            select: {
              id: true,
              batchCode: true,
              status: true,
              product: { select: { nameEn: true } },
            },
          },
          moistureReadings: {
            take: 1,
            select: { moistureBps: true, instrumentRef: true },
          },
          decision: {
            select: { decision: true, rejectionReason: true, notes: true },
          },
        },
      }),
      db.qualityStandard.findMany({
        where: { isActive: true },
        orderBy: { standardCode: "asc" },
        select: {
          id: true,
          productId: true,
          standardCode: true,
          gradeCode: true,
          maxMoistureBps: true,
        },
      }),
    ]);

    return NextResponse.json({
      pendingBatches: pendingBatches.map((b) => ({
        ...b,
        totalNetGrams: Number(b.totalNetGrams),
      })),
      inspections,
      standards,
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAuthenticatedUser();
    if (!actor.roleCode || !QC_WRITE_ROLES.includes(actor.roleCode)) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "Only Quality Inspectors or Supervisors can record quality inspections.",
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = createQualityInspectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid quality inspection payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const db = getDb();
    const batch = await db.produceBatch.findUnique({
      where: { id: parsed.data.batchId },
      select: {
        id: true,
        batchCode: true,
        productId: true,
        centreId: true,
        destinationWarehouseId: true,
        status: true,
      },
    });

    if (!batch) {
      return NextResponse.json({ error: "Batch not found." }, { status: 404 });
    }

    const isGlobal =
      hasStateWideScope(actor) || actor.roleCode === "SUPER_ADMIN";
    const centreIds = getScopeIds(actor, "COLLECTION_CENTRE");
    const warehouseIds = getScopeIds(actor, "WAREHOUSE");
    if (
      !isGlobal &&
      !centreIds.includes(batch.centreId) &&
      (!batch.destinationWarehouseId ||
        !warehouseIds.includes(batch.destinationWarehouseId))
    ) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have scope access to inspect this batch.",
      );
    }

    if (batch.status !== "READY_FOR_QC") {
      return NextResponse.json(
        {
          error: `Batch ${batch.batchCode} is currently ${batch.status} and cannot be inspected unless READY_FOR_QC.`,
        },
        { status: 409 },
      );
    }

    const standard = parsed.data.standardId
      ? await db.qualityStandard.findUnique({
          where: { id: parsed.data.standardId },
          select: { id: true, maxMoistureBps: true },
        })
      : await db.qualityStandard.findFirst({
          where: { productId: batch.productId, isActive: true },
          select: { id: true, maxMoistureBps: true },
        });

    if (!standard) {
      return NextResponse.json(
        { error: "No active QualityStandard found for this product." },
        { status: 404 },
      );
    }

    const moistureBps = Math.round(parsed.data.moisturePercent * 100);
    const inspectionStatus =
      parsed.data.decision === "APPROVED"
        ? "PASSED"
        : parsed.data.decision === "QUARANTINED"
          ? "CONDITIONAL"
          : "REJECTED";
    const nextBatchStatus =
      parsed.data.decision === "APPROVED"
        ? "QC_PASSED"
        : parsed.data.decision === "QUARANTINED"
          ? "QUARANTINED"
          : "QC_REJECTED";

    const inspectionCode = `QC-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

    const result = await db.$transaction(async (tx) => {
      const claim = await tx.produceBatch.updateMany({
        where: { id: batch.id, status: "READY_FOR_QC" },
        data: { status: nextBatchStatus },
      });

      if (claim.count === 0) {
        return "CONFLICT" as const;
      }

      const inspection = await tx.qualityInspection.create({
        data: {
          inspectionCode,
          batchId: batch.id,
          standardId: standard.id,
          inspectorUserId: actor.iamUserId,
          centreId: batch.centreId,
          warehouseId: batch.destinationWarehouseId,
          inspectionStage: parsed.data.inspectionStage,
          overallGrade: parsed.data.overallGrade,
          status: inspectionStatus,
        },
        select: {
          id: true,
          inspectionCode: true,
          status: true,
          overallGrade: true,
        },
      });

      await tx.qualityMoistureReading.create({
        data: {
          inspectionId: inspection.id,
          sampleNumber: 1,
          moistureBps,
          instrumentRef: parsed.data.instrumentRef ?? null,
        },
      });

      if (parsed.data.foreignMatterPercent !== undefined) {
        await tx.qualityInspectionParameter.create({
          data: {
            inspectionId: inspection.id,
            parameterName: "FOREIGN_MATTER",
            measuredValue: parsed.data.foreignMatterPercent.toFixed(2),
            unit: "PERCENT",
            passed: parsed.data.foreignMatterPercent <= 2.0,
          },
        });
      }

      await tx.qualityVerificationDecision.create({
        data: {
          inspectionId: inspection.id,
          decidedByUserId: actor.iamUserId,
          decision: parsed.data.decision,
          rejectionReason: parsed.data.rejectionReason ?? null,
          notes: parsed.data.notes ?? null,
        },
      });

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "QUALITY_INSPECTOR",
          portalCode: "OPERATIONS",
          actionType: "QUALITY_INSPECTION_RECORDED",
          entityType: "quality_inspections",
          entityId: inspection.id,
          previousState: { batchStatus: batch.status },
          newState: {
            batchStatus: nextBatchStatus,
            decision: parsed.data.decision,
            moistureBps,
            overallGrade: parsed.data.overallGrade,
          },
        },
        tx,
      );

      return { inspection, nextBatchStatus };
    });

    if (result === "CONFLICT") {
      return NextResponse.json(
        { error: "Batch was already inspected concurrently." },
        { status: 409 },
      );
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleAuthError(error);
  }
}
