import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/auth/authorization";
import { handleAuthError } from "@/lib/auth/require-permission";
import { getScopeIds, hasStateWideScope } from "@/lib/auth/scope";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { getDb } from "@/lib/db";
import { grievanceActionSchema } from "@/lib/reports/validation";

const OFFICER_ACTION_ROLES = new Set(["GRIEVANCE_OFFICER", "SUPERVISOR_ADMIN"]);
const uuidSchema = z.string().uuid();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requireAuthenticatedUser();
    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: "Invalid grievance ID." }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    const parsed = grievanceActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid grievance action payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const db = getDb();
    const existing = await db.grievanceCase.findUnique({
      where: { id },
      include: {
        resolutions: {
          orderBy: { resolvedAt: "desc" },
          take: 1,
        },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Grievance case not found." }, { status: 404 });
    }

    const { action, officerUserId, notes, resolutionType, remedialActionRef } =
      parsed.data;

    if (action === "APPEAL") {
      if (existing.submittedByUserId !== actor.iamUserId) {
        return NextResponse.json(
          { error: "Only the original submitter can appeal a resolved grievance." },
          { status: 403 },
        );
      }
      if (existing.status !== "RESOLVED" || existing.resolutions.length === 0) {
        return NextResponse.json(
          { error: "Only a resolved grievance with an active resolution can be appealed." },
          { status: 409 },
        );
      }

      const updated = await db.$transaction(async (tx) => {
        await tx.grievanceAppeal.create({
          data: {
            grievanceId: existing.id,
            resolutionId: existing.resolutions[0].id,
            appealedByUserId: actor.iamUserId,
            appealReason: notes,
            status: "SUBMITTED",
          },
        });

        const nextCase = await tx.grievanceCase.update({
          where: { id: existing.id },
          data: { status: "APPEALED" },
          select: { id: true, grievanceCode: true, status: true },
        });

        await recordAuditLog(
          {
            actorUserId: actor.iamUserId,
            actorRoleCode: actor.roleCode ?? "USER",
            portalCode: "COMMUNITY",
            actionType: "GRIEVANCE_APPEALED",
            entityType: "grievance_cases",
            entityId: existing.id,
            previousState: { status: existing.status },
            newState: { status: "APPEALED" },
          },
          tx,
        );

        return nextCase;
      });

      return NextResponse.json({ grievance: updated });
    }

    // Officer-only actions: ASSIGN, VERIFY, RESOLVE
    if (
      actor.isTechAdminOnly ||
      !actor.roleCode ||
      !OFFICER_ACTION_ROLES.has(actor.roleCode)
    ) {
      return NextResponse.json(
        {
          error:
            "Only an independent Grievance Officer or Supervisor Admin can assign, verify, or resolve grievances.",
        },
        { status: 403 },
      );
    }

    if (
      existing.submittedByUserId === actor.iamUserId ||
      existing.againstUserId === actor.iamUserId
    ) {
      return NextResponse.json(
        {
          error:
            "Conflict of interest: you cannot assign, verify, or resolve a grievance you submitted or are named in.",
        },
        { status: 403 },
      );
    }

    const districtIds = getScopeIds(actor, "DISTRICT");
    if (
      !hasStateWideScope(actor) &&
      districtIds.length > 0 &&
      existing.districtId &&
      !districtIds.includes(existing.districtId)
    ) {
      return NextResponse.json(
        { error: "You do not have district scope access to this grievance." },
        { status: 403 },
      );
    }

    if (action === "ASSIGN") {
      if (!["SUBMITTED", "ASSIGNED"].includes(existing.status)) {
        return NextResponse.json(
          { error: `Cannot assign a grievance in ${existing.status} status.` },
          { status: 409 },
        );
      }
      const targetOfficerId = officerUserId ?? actor.iamUserId;
      if (
        targetOfficerId === existing.submittedByUserId ||
        targetOfficerId === existing.againstUserId
      ) {
        return NextResponse.json(
          { error: "Cannot assign the submitter or subject of the grievance as officer." },
          { status: 400 },
        );
      }

      const updated = await db.$transaction(async (tx) => {
        await tx.grievanceAssignment.updateMany({
          where: { grievanceId: existing.id, isActive: true },
          data: { isActive: false },
        });
        await tx.grievanceAssignment.create({
          data: {
            grievanceId: existing.id,
            officerUserId: targetOfficerId,
            assignedByUserId: actor.iamUserId,
            isActive: true,
          },
        });
        const nextCase = await tx.grievanceCase.update({
          where: { id: existing.id },
          data: { status: "ASSIGNED" },
          select: { id: true, grievanceCode: true, status: true },
        });
        await recordAuditLog(
          {
            actorUserId: actor.iamUserId,
            actorRoleCode: actor.roleCode ?? "GRIEVANCE_OFFICER",
            portalCode: "OPERATIONS",
            actionType: "GRIEVANCE_ASSIGNED",
            entityType: "grievance_cases",
            entityId: existing.id,
            previousState: { status: existing.status },
            newState: { status: "ASSIGNED", officerUserId: targetOfficerId },
          },
          tx,
        );
        return nextCase;
      });
      return NextResponse.json({ grievance: updated });
    }

    if (action === "VERIFY") {
      if (!["SUBMITTED", "ASSIGNED", "INVESTIGATING"].includes(existing.status)) {
        return NextResponse.json(
          { error: `Cannot verify a grievance in ${existing.status} status.` },
          { status: 409 },
        );
      }

      const updated = await db.$transaction(async (tx) => {
        await tx.grievanceVerification.create({
          data: {
            grievanceId: existing.id,
            officerUserId: actor.iamUserId,
            investigationNotes: notes,
            verifiedFactsJson: { verifiedByRole: actor.roleCode ?? "GRIEVANCE_OFFICER" },
          },
        });
        const nextCase = await tx.grievanceCase.update({
          where: { id: existing.id },
          data: { status: "INVESTIGATING" },
          select: { id: true, grievanceCode: true, status: true },
        });
        await recordAuditLog(
          {
            actorUserId: actor.iamUserId,
            actorRoleCode: actor.roleCode ?? "GRIEVANCE_OFFICER",
            portalCode: "OPERATIONS",
            actionType: "GRIEVANCE_VERIFIED",
            entityType: "grievance_cases",
            entityId: existing.id,
            previousState: { status: existing.status },
            newState: { status: "INVESTIGATING" },
          },
          tx,
        );
        return nextCase;
      });
      return NextResponse.json({ grievance: updated });
    }

    // RESOLVE
    if (!["ASSIGNED", "INVESTIGATING", "APPEALED"].includes(existing.status)) {
      return NextResponse.json(
        { error: `Cannot resolve a grievance in ${existing.status} status.` },
        { status: 409 },
      );
    }

    const updated = await db.$transaction(async (tx) => {
      await tx.grievanceResolution.create({
        data: {
          grievanceId: existing.id,
          resolvedByUserId: actor.iamUserId,
          resolutionType: resolutionType ?? "CORRECTIVE_ACTION",
          resolutionSummary: notes,
          remedialActionRef: remedialActionRef ?? null,
        },
      });
      const nextCase = await tx.grievanceCase.update({
        where: { id: existing.id },
        data: { status: "RESOLVED" },
        select: { id: true, grievanceCode: true, status: true },
      });
      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "GRIEVANCE_OFFICER",
          portalCode: "OPERATIONS",
          actionType: "GRIEVANCE_RESOLVED",
          entityType: "grievance_cases",
          entityId: existing.id,
          previousState: { status: existing.status },
          newState: {
            status: "RESOLVED",
            resolutionType: resolutionType ?? "CORRECTIVE_ACTION",
          },
        },
        tx,
      );
      return nextCase;
    });

    return NextResponse.json({ grievance: updated });
  } catch (error) {
    return handleAuthError(error);
  }
}
