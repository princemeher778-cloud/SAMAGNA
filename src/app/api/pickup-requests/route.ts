import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError } from "@/lib/auth/require-permission";
import {
  canAccessCollectionCentre,
  canAccessCommunity,
  getScopeIds,
  hasStateWideScope,
} from "@/lib/auth/scope";
import { createPickupRequestSchema } from "@/lib/produce/validation";

function serializeRequest(r: {
  id: string;
  requestCode: string;
  status: string;
  requestedQuantityGrams: bigint;
  preferredPickupDate: Date;
  preferredWindow: string;
  notes: string | null;
  photoStoragePath: string | null;
  scheduledFor: Date | null;
  arrivedAt: Date | null;
  completedAt: Date | null;
  cancelledAt: Date | null;
  cancellationReason: string | null;
  linkedCollectionId: string | null;
  createdAt: Date;
  updatedAt: Date;
  product?: { id: string; productCode: string; nameEn: string; nameLocal: string | null };
  centre?: { id: string; centreCode: string; nameEn: string };
  community?: { id: string; communityCode: string; villageNameEn: string };
  collector?: { id: string; collectorCode: string; displayAlias: string };
}) {
  return {
    id: r.id,
    requestCode: r.requestCode,
    status: r.status,
    requestedQuantityGrams: Number(r.requestedQuantityGrams),
    requestedQuantityKg: Number(r.requestedQuantityGrams) / 1000,
    preferredPickupDate: r.preferredPickupDate.toISOString().slice(0, 10),
    preferredWindow: r.preferredWindow,
    notes: r.notes,
    photoStoragePath: r.photoStoragePath,
    scheduledFor: r.scheduledFor?.toISOString() ?? null,
    arrivedAt: r.arrivedAt?.toISOString() ?? null,
    completedAt: r.completedAt?.toISOString() ?? null,
    cancelledAt: r.cancelledAt?.toISOString() ?? null,
    cancellationReason: r.cancellationReason,
    linkedCollectionId: r.linkedCollectionId,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    ...(r.product ? { product: r.product } : {}),
    ...(r.centre ? { centre: r.centre } : {}),
    ...(r.community ? { community: r.community } : {}),
    ...(r.collector ? { collector: r.collector } : {}),
  };
}

export async function GET(request: NextRequest) {
  try {
    const actor = await requireAuthenticatedUser();
    const db = getDb();
    const status = request.nextUrl.searchParams.get("status");

    const isGlobal =
      hasStateWideScope(actor) || actor.roleCode === "SUPER_ADMIN";
    const communityIds = getScopeIds(actor, "COMMUNITY");
    const centreIds = getScopeIds(actor, "COLLECTION_CENTRE");
    const districtIds = getScopeIds(actor, "DISTRICT");

    let scopeWhere: Record<string, unknown>;
    if (actor.roleCode === "COLLECTOR") {
      if (!actor.collectorId) {
        return NextResponse.json({ items: [] });
      }
      scopeWhere = { collectorId: actor.collectorId };
    } else if (isGlobal) {
      scopeWhere = {};
    } else if (
      actor.permissions.has(PERMISSIONS.COMMUNITY_REPRESENTATIVE_ASSIST) ||
      actor.permissions.has(PERMISSIONS.PRODUCE_WEIGHMENT_RECORD) ||
      actor.permissions.has(PERMISSIONS.DASHBOARD_SUPPLY_CHAIN_MONITOR_VIEW)
    ) {
      const orClauses: Record<string, unknown>[] = [];
      if (communityIds.length > 0) orClauses.push({ communityId: { in: communityIds } });
      if (centreIds.length > 0) orClauses.push({ centreId: { in: centreIds } });
      if (districtIds.length > 0) {
        orClauses.push({ community: { block: { districtId: { in: districtIds } } } });
      }
      scopeWhere =
        orClauses.length > 0
          ? { OR: orClauses }
          : { id: "00000000-0000-0000-0000-000000000000" };
    } else {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to view pickup requests.",
      );
    }

    const rows = await db.producePickupRequest.findMany({
      where: {
        ...scopeWhere,
        ...(status && status !== "ALL" ? { status } : {}),
      },
      include: {
        product: {
          select: { id: true, productCode: true, nameEn: true, nameLocal: true },
        },
        centre: { select: { id: true, centreCode: true, nameEn: true } },
        community: {
          select: { id: true, communityCode: true, villageNameEn: true },
        },
        collector: {
          select: { id: true, collectorCode: true, displayAlias: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({
      items: rows.map(serializeRequest),
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await requireAuthenticatedUser();
    if (!actor.permissions.has(PERMISSIONS.COMMUNITY_COLLECTION_SUBMIT)) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to submit pickup requests.",
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const parsed = createPickupRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid pickup request details.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const db = getDb();

    // Idempotency check
    const existingByKey = await db.producePickupRequest.findUnique({
      where: { idempotencyKey: parsed.data.idempotencyKey },
      include: {
        product: {
          select: { id: true, productCode: true, nameEn: true, nameLocal: true },
        },
        centre: { select: { id: true, centreCode: true, nameEn: true } },
        community: {
          select: { id: true, communityCode: true, villageNameEn: true },
        },
        collector: {
          select: { id: true, collectorCode: true, displayAlias: true },
        },
      },
    });
    if (existingByKey) {
      return NextResponse.json({
        ok: true,
        deduplicated: true,
        request: serializeRequest(existingByKey),
      });
    }

    // Resolve collector strictly on the server (never trust client collector/community IDs)
    let targetCollectorId = actor.collectorId;
    let targetCommunityId = actor.collectorCommunityId;

    if (parsed.data.onBehalfOfCollectorId) {
      if (!actor.permissions.has(PERMISSIONS.COMMUNITY_REPRESENTATIVE_ASSIST)) {
        throw new AuthError(
          403,
          "FORBIDDEN",
          "You are not authorized to submit requests on behalf of another collector.",
        );
      }
      const assistedCollector = await db.communityCollector.findUnique({
        where: { id: parsed.data.onBehalfOfCollectorId },
        select: { id: true, communityId: true, isActive: true },
      });
      if (!assistedCollector || !assistedCollector.isActive) {
        return NextResponse.json({ error: "Collector not found." }, { status: 404 });
      }
      const canAssist = await canAccessCommunity(
        actor,
        assistedCollector.communityId,
      );
      if (!canAssist) {
        throw new AuthError(
          403,
          "SCOPE_DENIED",
          "Collector does not belong to your assigned community scope.",
        );
      }
      targetCollectorId = assistedCollector.id;
      targetCommunityId = assistedCollector.communityId;
    }

    if (!targetCollectorId || !targetCommunityId) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "No verified collector profile is linked to your account.",
      );
    }

    const [product, centre] = await Promise.all([
      db.produceProduct.findUnique({
        where: { id: parsed.data.productId },
        select: { id: true, isActive: true },
      }),
      db.geoCollectionCentre.findUnique({
        where: { id: parsed.data.centreId },
        select: { id: true, status: true },
      }),
    ]);

    if (!product || !product.isActive) {
      return NextResponse.json({ error: "Selected produce item is invalid or inactive." }, { status: 400 });
    }
    if (!centre || centre.status !== "ACTIVE") {
      return NextResponse.json({ error: "Selected collection centre is invalid or inactive." }, { status: 400 });
    }

    const hasCentreAccess = await canAccessCollectionCentre(actor, centre.id);
    if (!hasCentreAccess && actor.roleCode !== "COLLECTOR") {
      throw new AuthError(
        403,
        "SCOPE_DENIED",
        "Collection centre is outside your authorized scope.",
      );
    }

    const requestedQuantityGrams = BigInt(
      Math.round(parsed.data.requestedQuantityKg * 1000),
    );
    const requestCode = `PKP-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;

    const created = await db.$transaction(async (tx) => {
      const row = await tx.producePickupRequest.create({
        data: {
          requestCode,
          idempotencyKey: parsed.data.idempotencyKey,
          collectorId: targetCollectorId,
          submittedByUserId: actor.iamUserId,
          communityId: targetCommunityId,
          centreId: centre.id,
          productId: product.id,
          requestedQuantityGrams,
          preferredPickupDate: new Date(`${parsed.data.preferredPickupDate}T00:00:00.000Z`),
          preferredWindow: parsed.data.preferredWindow,
          notes: parsed.data.notes ?? null,
          photoStoragePath: parsed.data.photoStoragePath ?? null,
          status: "SUBMITTED",
        },
        include: {
          product: {
            select: { id: true, productCode: true, nameEn: true, nameLocal: true },
          },
          centre: { select: { id: true, centreCode: true, nameEn: true } },
          community: {
            select: { id: true, communityCode: true, villageNameEn: true },
          },
          collector: {
            select: { id: true, collectorCode: true, displayAlias: true },
          },
        },
      });

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "COLLECTOR",
          portalCode: "COMMUNITY",
          actionType: "PICKUP_REQUEST_SUBMITTED",
          entityType: "produce_pickup_requests",
          entityId: row.id,
          newState: {
            requestCode: row.requestCode,
            collectorId: targetCollectorId,
            communityId: targetCommunityId,
            centreId: centre.id,
            productId: product.id,
            requestedQuantityGrams: Number(requestedQuantityGrams),
            status: "SUBMITTED",
          },
        },
        tx,
      );

      return row;
    });

    return NextResponse.json(
      { ok: true, request: serializeRequest(created) },
      { status: 201 },
    );
  } catch (error) {
    return handleAuthError(error);
  }
}
