import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/authorization";
import { handleAuthError } from "@/lib/auth/require-permission";
import { getScopeIds, hasStateWideScope } from "@/lib/auth/scope";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { getDb } from "@/lib/db";
import { createGrievanceSchema } from "@/lib/reports/validation";

const OFFICER_ROLES = new Set([
  "GRIEVANCE_OFFICER",
  "SUPERVISOR_ADMIN",
  "SUPER_ADMIN",
  "AUDIT_REVIEWER",
]);

export async function GET() {
  try {
    const actor = await requireAuthenticatedUser();
    const db = getDb();

    const isOfficer = actor.roleCode !== null && OFFICER_ROLES.has(actor.roleCode);
    const districtIds = getScopeIds(actor, "DISTRICT");
    const isGlobal = hasStateWideScope(actor) || actor.roleCode === "SUPER_ADMIN";
    const whereClause = isOfficer
      ? !isGlobal && districtIds.length > 0
        ? {
            OR: [
              { districtId: { in: districtIds } },
              { districtId: null },
            ],
          }
        : {}
      : { submittedByUserId: actor.iamUserId };

    const [cases, categories] = await Promise.all([
      db.grievanceCase.findMany({
        where: whereClause,
        orderBy: { submittedAt: "desc" },
        take: 100,
        select: {
          id: true,
          grievanceCode: true,
          categoryId: true,
          submittedByUserId: true,
          districtId: true,
          subjectEntityType: true,
          subjectEntityId: true,
          isConfidential: true,
          summary: true,
          status: true,
          submittedAt: true,
          updatedAt: true,
          category: {
            select: { categoryCode: true, name: true, slaHours: true },
          },
          district: {
            select: { nameEn: true },
          },
          resolutions: {
            orderBy: { resolvedAt: "desc" },
            take: 1,
            select: {
              id: true,
              resolutionType: true,
              resolutionSummary: true,
              remedialActionRef: true,
              resolvedAt: true,
            },
          },
        },
      }),
      db.grievanceCategory.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: {
          id: true,
          categoryCode: true,
          name: true,
          slaHours: true,
        },
      }),
    ]);

    return NextResponse.json({ cases, categories });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAuthenticatedUser();
    const body = await request.json().catch(() => null);
    const parsed = createGrievanceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid grievance submission.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const db = getDb();
    const category = await db.grievanceCategory.findFirst({
      where: { id: parsed.data.categoryId, isActive: true },
      select: { id: true, categoryCode: true },
    });
    if (!category) {
      return NextResponse.json(
        { error: "Selected grievance category was not found or is inactive." },
        { status: 404 },
      );
    }

    const grievanceCode = `GRV-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

    const districtIds = getScopeIds(actor, "DISTRICT");
    const grievance = await db.$transaction(async (tx) => {
      const created = await tx.grievanceCase.create({
        data: {
          grievanceCode,
          categoryId: category.id,
          submittedByUserId: actor.iamUserId,
          collectorId: actor.collectorId ?? null,
          districtId: parsed.data.districtId ?? districtIds[0] ?? null,
          subjectEntityType: parsed.data.subjectEntityType,
          subjectEntityId: parsed.data.subjectEntityId ?? null,
          isConfidential: parsed.data.isConfidential,
          summary: parsed.data.summary,
          status: "SUBMITTED",
        },
        select: {
          id: true,
          grievanceCode: true,
          status: true,
          submittedAt: true,
        },
      });

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "USER",
          portalCode: "COMMUNITY",
          actionType: "GRIEVANCE_SUBMITTED",
          entityType: "grievance_cases",
          entityId: created.id,
          newState: {
            grievanceCode: created.grievanceCode,
            categoryCode: category.categoryCode,
            status: created.status,
          },
        },
        tx,
      );

      return created;
    });

    return NextResponse.json({ grievance }, { status: 201 });
  } catch (error) {
    return handleAuthError(error);
  }
}
