import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { AuthError } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError, requirePermission } from "@/lib/auth/require-permission";
import {
  getScopeIds,
  hasStateWideScope,
  requireCollectionCentreAccess,
} from "@/lib/auth/scope";
import {
  calculateAndValidateNetGrams,
  calculateGrossValuePaise,
} from "@/lib/produce/pickup-state-machine";
import { recordWeighmentSchema } from "@/lib/produce/validation";

export async function GET(request: NextRequest) {
  try {
    const actor = await requirePermission(PERMISSIONS.PRODUCE_WEIGHMENT_RECORD);
    const db = getDb();
    const centreIdParam = request.nextUrl.searchParams.get("centreId");

    if (centreIdParam) {
      await requireCollectionCentreAccess(actor, centreIdParam);
    }

    const isGlobal =
      hasStateWideScope(actor) || actor.roleCode === "SUPER_ADMIN";
    const centreIds = getScopeIds(actor, "COLLECTION_CENTRE");

    const collections = await db.produceCollection.findMany({
      where: {
        ...(centreIdParam ? { centreId: centreIdParam } : {}),
        ...(!centreIdParam && !isGlobal
          ? centreIds.length > 0
            ? { centreId: { in: centreIds } }
            : { id: "00000000-0000-0000-0000-000000000000" }
          : {}),
      },
      include: {
        collector: { select: { id: true, collectorCode: true, displayAlias: true } },
        centre: { select: { id: true, centreCode: true, nameEn: true } },
        items: {
          include: {
            product: { select: { id: true, productCode: true, nameEn: true } },
            weighments: {
              where: { isCurrent: true },
              take: 1,
            },
            batchItems: {
              include: {
                batch: { select: { id: true, batchCode: true, status: true } },
              },
            },
          },
        },
      },
      orderBy: { submittedAt: "desc" },
      take: 50,
    });

    return NextResponse.json({
      items: collections.map((c) => ({
        id: c.id,
        collectionCode: c.collectionCode,
        status: c.status,
        submittedAt: c.submittedAt.toISOString(),
        collector: c.collector,
        centre: c.centre,
        items: c.items.map((item) => ({
          id: item.id,
          product: item.product,
          preliminaryGrade: item.preliminaryGrade,
          acceptedNetGrams: item.acceptedNetGrams ? Number(item.acceptedNetGrams) : null,
          weighment: item.weighments[0]
            ? {
                grossWeightGrams: Number(item.weighments[0].grossWeightGrams),
                tareWeightGrams: Number(item.weighments[0].tareWeightGrams),
                netWeightGrams: Number(item.weighments[0].netWeightGrams),
                bagCount: item.weighments[0].bagCount,
                weighedAt: item.weighments[0].weighedAt.toISOString(),
              }
            : null,
          batches: item.batchItems.map((bi) => bi.batch),
        })),
      })),
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await requirePermission(PERMISSIONS.PRODUCE_WEIGHMENT_RECORD);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const parsed = recordWeighmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid weighment payload.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const data = parsed.data;
    await requireCollectionCentreAccess(actor, data.centreId);

    const netWeightGrams = calculateAndValidateNetGrams(
      data.grossWeightGrams,
      data.tareWeightGrams,
    );

    const db = getDb();

    const existingCollection = await db.produceCollection.findUnique({
      where: { idempotencyKey: data.idempotencyKey },
    });
    if (existingCollection) {
      return NextResponse.json({
        ok: true,
        deduplicated: true,
        collectionCode: existingCollection.collectionCode,
      });
    }

    const [collector, product, centre] = await Promise.all([
      db.communityCollector.findUnique({
        where: { id: data.collectorId },
        select: { id: true, collectorCode: true, displayAlias: true },
      }),
      db.produceProduct.findUnique({
        where: { id: data.productId },
        select: { id: true, productCode: true, nameEn: true },
      }),
      db.geoCollectionCentre.findUnique({
        where: { id: data.centreId },
        select: { id: true, centreCode: true, nameEn: true },
      }),
    ]);

    if (!collector || !product || !centre) {
      return NextResponse.json(
        { error: "Invalid collector, product, or collection centre reference." },
        { status: 400 },
      );
    }

    if (data.pickupRequestId) {
      const pickupReq = await db.producePickupRequest.findUnique({
        where: { id: data.pickupRequestId },
        select: { id: true, collectorId: true, centreId: true, status: true },
      });
      if (!pickupReq) {
        return NextResponse.json({ error: "Pickup request not found." }, { status: 404 });
      }
      if (pickupReq.collectorId !== data.collectorId || pickupReq.centreId !== data.centreId) {
        throw new AuthError(
          400,
          "FORBIDDEN",
          "Pickup request does not match the selected collector or centre.",
        );
      }
      if (["ACCEPTED", "REJECTED", "CANCELLED"].includes(pickupReq.status)) {
        return NextResponse.json(
          { error: `Pickup request is already ${pickupReq.status}.` },
          { status: 409 },
        );
      }
    }

    const today = new Date();
    const activePrice = await db.financeProcurementPrice.findFirst({
      where: {
        productId: product.id,
        effectiveFrom: { lte: today },
        OR: [{ effectiveTo: null }, { effectiveTo: { gte: today } }],
        programme: { status: "ACTIVE" },
      },
      include: { programme: { select: { name: true, isOfficialGovtScheme: true } } },
      orderBy: { effectiveFrom: "desc" },
    });

    const appliedRatePerKgPaise = activePrice?.pricePaisePerKg ?? BigInt(0);
    const grossValuePaise = calculateGrossValuePaise(
      netWeightGrams,
      appliedRatePerKgPaise,
    );

    const collectionCode = `COLL-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
    const isRejected = data.preliminaryGrade === "REJECTED";

    const result = await db.$transaction(async (tx) => {
      let session = await tx.produceCollectionSession.findFirst({
        where: { centreId: centre.id, status: "OPEN" },
        orderBy: { openedAt: "desc" },
      });

      if (!session) {
        let season = await tx.produceSeason.findFirst({
          where: { status: "OPEN" },
          orderBy: { startDate: "desc" },
        });
        if (!season) {
          season = await tx.produceSeason.create({
            data: {
              seasonCode: `SSN-${today.getUTCFullYear()}`,
              name: `Harvest Season ${today.getUTCFullYear()}`,
              startDate: new Date(Date.UTC(today.getUTCFullYear(), 0, 1)),
              endDate: new Date(Date.UTC(today.getUTCFullYear(), 11, 31)),
              status: "OPEN",
              createdByUserId: actor.iamUserId,
            },
          });
        }
        session = await tx.produceCollectionSession.create({
          data: {
            sessionCode: `SES-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`,
            centreId: centre.id,
            seasonId: season.id,
            openedByUserId: actor.iamUserId,
            status: "OPEN",
          },
        });
      }

      const collection = await tx.produceCollection.create({
        data: {
          collectionCode,
          idempotencyKey: data.idempotencyKey,
          sessionId: session.id,
          centreId: centre.id,
          collectorId: collector.id,
          recordedByUserId: actor.iamUserId,
          submissionMode: "CENTRE_WEIGHMENT",
          status: isRejected ? "REJECTED" : "VERIFIED",
          notes: data.notes ?? null,
        },
      });

      const collectionItem = await tx.produceCollectionItem.create({
        data: {
          collectionId: collection.id,
          productId: product.id,
          declaredBagCount: data.bagCount,
          acceptedNetGrams: netWeightGrams,
          preliminaryGrade: data.preliminaryGrade,
          status: isRejected ? "REJECTED" : "WEIGHED",
        },
      });

      const weighment = await tx.produceWeighmentRecord.create({
        data: {
          collectionItemId: collectionItem.id,
          centreId: centre.id,
          operatorUserId: actor.iamUserId,
          grossWeightGrams: BigInt(data.grossWeightGrams),
          tareWeightGrams: BigInt(data.tareWeightGrams),
          netWeightGrams,
          bagCount: data.bagCount,
          scaleDeviceRef: data.scaleDeviceRef ?? null,
          isCurrent: true,
        },
      });

      let batch: { id: string; batchCode: string; status: string } | null = null;
      if (data.createBatch && !isRejected) {
        const batchCode = `BCH-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
        const createdBatch = await tx.produceBatch.create({
          data: {
            batchCode,
            productId: product.id,
            seasonId: session.seasonId,
            centreId: centre.id,
            totalNetGrams: netWeightGrams,
            totalBags: data.bagCount,
            status: "READY_FOR_QC",
            createdByUserId: actor.iamUserId,
          },
        });

        await tx.produceBatchItem.create({
          data: {
            batchId: createdBatch.id,
            collectionItemId: collectionItem.id,
            allocatedGrams: netWeightGrams,
          },
        });

        batch = {
          id: createdBatch.id,
          batchCode: createdBatch.batchCode,
          status: createdBatch.status,
        };
      }

      if (data.pickupRequestId) {
        const claimed = await tx.producePickupRequest.updateMany({
          where: {
            id: data.pickupRequestId,
            status: { notIn: ["ACCEPTED", "REJECTED", "CANCELLED"] },
          },
          data: {
            status: isRejected ? "REJECTED" : "ACCEPTED",
            completedAt: today,
            linkedCollectionId: collection.id,
          },
        });
        if (claimed.count !== 1) {
          throw new AuthError(
            409,
            "FORBIDDEN",
            "Pickup request was already weighed or closed concurrently.",
          );
        }
      }

      await recordAuditLog(
        {
          actorUserId: actor.iamUserId,
          actorRoleCode: actor.roleCode ?? "COLLECTION_MANAGER",
          portalCode: "OPERATIONS",
          actionType: "DIGITAL_WEIGHMENT_RECORDED",
          entityType: "produce_collections",
          entityId: collection.id,
          newState: {
            collectionCode: collection.collectionCode,
            grossWeightGrams: data.grossWeightGrams,
            tareWeightGrams: data.tareWeightGrams,
            netWeightGrams: Number(netWeightGrams),
            preliminaryGrade: data.preliminaryGrade,
            batchCode: batch?.batchCode ?? null,
            pickupRequestId: data.pickupRequestId ?? null,
          },
        },
        tx,
      );

      return { collection, weighment, batch };
    });

    return NextResponse.json(
      {
        ok: true,
        receipt: {
          collectionId: result.collection.id,
          receiptNumber: result.collection.collectionCode,
          collectorCode: collector.collectorCode,
          collectorAlias: collector.displayAlias,
          centreCode: centre.centreCode,
          centreName: centre.nameEn,
          productCode: product.productCode,
          productName: product.nameEn,
          grossWeightGrams: data.grossWeightGrams,
          tareWeightGrams: data.tareWeightGrams,
          netWeightGrams: Number(netWeightGrams),
          bagCount: data.bagCount,
          preliminaryGrade: data.preliminaryGrade,
          appliedRatePerKgPaise: Number(appliedRatePerKgPaise),
          grossValuePaise: Number(grossValuePaise),
          rateSource: activePrice
            ? `${activePrice.programme.name}${activePrice.programme.isOfficialGovtScheme ? " (Official Scheme)" : ""}`
            : "Rate pending procurement configuration",
          verificationStatus: result.collection.status,
          paymentStatus: "PENDING_FINANCE_VERIFICATION",
          batchId: result.batch?.id ?? null,
          batchCode: result.batch?.batchCode ?? null,
          timestamp: result.weighment.weighedAt.toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleAuthError(error);
  }
}
