import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError } from "@/lib/auth/require-permission";
import {
  canAccessCollectionCentre,
  canAccessCommunity,
  hasStateWideScope,
} from "@/lib/auth/scope";
import {
  CANCELLABLE_PICKUP_STATUSES,
  calculateAndValidateNetGrams,
  canTransitionPickupStatus,
  type PickupStatus,
} from "@/lib/produce/pickup-state-machine";
import {
  cancelPickupRequestSchema,
  createPickupRequestSchema,
  pickupTransitionSchema,
  recordWeighmentSchema,
} from "@/lib/produce/validation";

const syncOperationSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(128),
  operationType: z.enum([
    "PICKUP_CREATE",
    "PICKUP_CANCEL",
    "PICKUP_TRANSITION",
    "WEIGHMENT_RECORD",
  ]),
  payload: z.record(z.string(), z.unknown()),
  payloadHash: z.string().optional(),
});

const syncBatchSchema = z.object({
  operations: z.array(syncOperationSchema).min(1).max(25),
});

const ACTION_TO_STATUS: Record<string, PickupStatus> = {
  ACKNOWLEDGE: "ACKNOWLEDGED",
  SCHEDULE: "SCHEDULED",
  ASSIGN_STAFF: "PICKUP_ASSIGNED",
  MARK_COLLECTED: "COLLECTED",
  MARK_WEIGHMENT_PENDING: "WEIGHMENT_PENDING",
};

export async function POST(request: NextRequest) {
  try {
    const actor = await requireAuthenticatedUser();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const parsedBatch = syncBatchSchema.safeParse(body);
    if (!parsedBatch.success) {
      return NextResponse.json(
        { error: parsedBatch.error.issues[0]?.message ?? "Invalid sync batch." },
        { status: 400 },
      );
    }

    const db = getDb();
    const results: Array<{
      idempotencyKey: string;
      status: "SYNCED" | "CONFLICT" | "FAILED";
      message?: string;
      serverData?: Record<string, unknown>;
    }> = [];

    for (const op of parsedBatch.data.operations) {
      try {
        if (op.operationType === "PICKUP_CREATE") {
          if (!actor.permissions.has(PERMISSIONS.COMMUNITY_COLLECTION_SUBMIT)) {
            results.push({
              idempotencyKey: op.idempotencyKey,
              status: "FAILED",
              message: "Missing permission to submit pickup requests.",
            });
            continue;
          }

          const parsedPayload = createPickupRequestSchema.safeParse({
            ...op.payload,
            idempotencyKey: op.idempotencyKey,
          });
          if (!parsedPayload.success) {
            results.push({
              idempotencyKey: op.idempotencyKey,
              status: "FAILED",
              message: parsedPayload.error.issues[0]?.message ?? "Invalid pickup payload.",
            });
            continue;
          }

          const existing = await db.producePickupRequest.findUnique({
            where: { idempotencyKey: op.idempotencyKey },
            select: {
              id: true,
              requestCode: true,
              productId: true,
              centreId: true,
              requestedQuantityGrams: true,
              status: true,
            },
          });

          const requestedGrams = BigInt(
            Math.round(parsedPayload.data.requestedQuantityKg * 1000),
          );

          if (existing) {
            const samePayload =
              existing.productId === parsedPayload.data.productId &&
              existing.centreId === parsedPayload.data.centreId &&
              existing.requestedQuantityGrams === requestedGrams;

            if (samePayload) {
              results.push({
                idempotencyKey: op.idempotencyKey,
                status: "SYNCED",
                serverData: { requestCode: existing.requestCode, status: existing.status },
              });
            } else {
              results.push({
                idempotencyKey: op.idempotencyKey,
                status: "CONFLICT",
                message: "Idempotency key already used with different payload.",
                serverData: {
                  id: existing.id,
                  requestCode: existing.requestCode,
                  status: existing.status,
                  requestedQuantityKg: Number(existing.requestedQuantityGrams) / 1000,
                },
              });
            }
            continue;
          }

          if (!actor.collectorId || !actor.collectorCommunityId) {
            results.push({
              idempotencyKey: op.idempotencyKey,
              status: "FAILED",
              message: "No verified collector profile linked to your account.",
            });
            continue;
          }

          const [product, centre] = await Promise.all([
            db.produceProduct.findUnique({
              where: { id: parsedPayload.data.productId },
              select: { id: true, isActive: true },
            }),
            db.geoCollectionCentre.findUnique({
              where: { id: parsedPayload.data.centreId },
              select: { id: true, status: true },
            }),
          ]);

          if (!product?.isActive || centre?.status !== "ACTIVE") {
            results.push({
              idempotencyKey: op.idempotencyKey,
              status: "FAILED",
              message: "Produce or collection centre is invalid or inactive.",
            });
            continue;
          }

          const requestCode = `PKP-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
          const created = await db.$transaction(async (tx) => {
            const row = await tx.producePickupRequest.create({
              data: {
                requestCode,
                idempotencyKey: op.idempotencyKey,
                collectorId: actor.collectorId!,
                submittedByUserId: actor.iamUserId,
                communityId: actor.collectorCommunityId!,
                centreId: centre.id,
                productId: product.id,
                requestedQuantityGrams: requestedGrams,
                preferredPickupDate: new Date(
                  `${parsedPayload.data.preferredPickupDate}T00:00:00.000Z`,
                ),
                preferredWindow: parsedPayload.data.preferredWindow,
                notes: parsedPayload.data.notes ?? null,
                photoStoragePath: parsedPayload.data.photoStoragePath ?? null,
                status: "SUBMITTED",
              },
            });

            await recordAuditLog(
              {
                actorUserId: actor.iamUserId,
                actorRoleCode: actor.roleCode ?? "COLLECTOR",
                portalCode: "COMMUNITY",
                actionType: "OFFLINE_PICKUP_SYNCED",
                entityType: "produce_pickup_requests",
                entityId: row.id,
                newState: {
                  requestCode: row.requestCode,
                  idempotencyKey: op.idempotencyKey,
                  status: "SUBMITTED",
                },
              },
              tx,
            );
            return row;
          });

          results.push({
            idempotencyKey: op.idempotencyKey,
            status: "SYNCED",
            serverData: { requestCode: created.requestCode, status: created.status },
          });
          continue;
        }

        if (op.operationType === "PICKUP_CANCEL") {
          const requestId =
            typeof op.payload.requestId === "string" ? op.payload.requestId : "";
          const parsedCancel = cancelPickupRequestSchema.safeParse(op.payload);
          if (!requestId || !parsedCancel.success) {
            results.push({
              idempotencyKey: op.idempotencyKey,
              status: "FAILED",
              message: "Invalid cancellation payload.",
            });
            continue;
          }

          const existing = await db.producePickupRequest.findUnique({
            where: { id: requestId },
          });
          if (!existing) {
            results.push({
              idempotencyKey: op.idempotencyKey,
              status: "FAILED",
              message: "Pickup request not found.",
            });
            continue;
          }

          const isOwner = Boolean(
            actor.collectorId && existing.collectorId === actor.collectorId,
          );
          const isCentreStaff =
            actor.permissions.has(PERMISSIONS.PRODUCE_WEIGHMENT_RECORD) &&
            (await canAccessCollectionCentre(actor, existing.centreId));

          if (!isOwner && !isCentreStaff) {
            results.push({
              idempotencyKey: op.idempotencyKey,
              status: "FAILED",
              message: "Not authorized to cancel this pickup request.",
            });
            continue;
          }

          if (existing.status === "CANCELLED") {
            results.push({
              idempotencyKey: op.idempotencyKey,
              status: "SYNCED",
              serverData: { requestCode: existing.requestCode, status: "CANCELLED" },
            });
            continue;
          }

          if (
            !CANCELLABLE_PICKUP_STATUSES.includes(existing.status as PickupStatus)
          ) {
            results.push({
              idempotencyKey: op.idempotencyKey,
              status: "CONFLICT",
              message: `Request is already ${existing.status} on the server.`,
              serverData: {
                id: existing.id,
                requestCode: existing.requestCode,
                status: existing.status,
                updatedAt: existing.updatedAt.toISOString(),
              },
            });
            continue;
          }

          await db.$transaction(async (tx) => {
            await tx.producePickupRequest.updateMany({
              where: { id: existing.id, status: existing.status },
              data: {
                status: "CANCELLED",
                cancelledAt: new Date(),
                cancelledByUserId: actor.iamUserId,
                cancellationReason: parsedCancel.data.reason,
              },
            });
            await recordAuditLog(
              {
                actorUserId: actor.iamUserId,
                actorRoleCode: actor.roleCode ?? "COLLECTOR",
                portalCode: "COMMUNITY",
                actionType: "OFFLINE_PICKUP_CANCEL_SYNCED",
                entityType: "produce_pickup_requests",
                entityId: existing.id,
                previousState: { status: existing.status },
                newState: { status: "CANCELLED" },
              },
              tx,
            );
          });

          results.push({
            idempotencyKey: op.idempotencyKey,
            status: "SYNCED",
            serverData: { requestCode: existing.requestCode, status: "CANCELLED" },
          });
          continue;
        }

        if (op.operationType === "PICKUP_TRANSITION") {
          const requestId =
            typeof op.payload.requestId === "string" ? op.payload.requestId : "";
          const parsedTrans = pickupTransitionSchema.safeParse(op.payload);
          if (!requestId || !parsedTrans.success) {
            results.push({
              idempotencyKey: op.idempotencyKey,
              status: "FAILED",
              message: "Invalid transition payload.",
            });
            continue;
          }

          const existing = await db.producePickupRequest.findUnique({
            where: { id: requestId },
          });
          if (!existing) {
            results.push({
              idempotencyKey: op.idempotencyKey,
              status: "FAILED",
              message: "Pickup request not found.",
            });
            continue;
          }

          const targetStatus = ACTION_TO_STATUS[parsedTrans.data.action];
          const isGlobal =
            hasStateWideScope(actor) || actor.roleCode === "SUPER_ADMIN";
          const allowed =
            isGlobal ||
            (parsedTrans.data.action === "ACKNOWLEDGE" &&
              actor.permissions.has(PERMISSIONS.COMMUNITY_REPRESENTATIVE_ASSIST) &&
              (await canAccessCommunity(actor, existing.communityId))) ||
            (actor.permissions.has(PERMISSIONS.PRODUCE_WEIGHMENT_RECORD) &&
              (await canAccessCollectionCentre(actor, existing.centreId)));

          if (!allowed) {
            results.push({
              idempotencyKey: op.idempotencyKey,
              status: "FAILED",
              message: "Not authorized for this pickup transition.",
            });
            continue;
          }

          if (existing.status === targetStatus) {
            results.push({
              idempotencyKey: op.idempotencyKey,
              status: "SYNCED",
              serverData: { requestCode: existing.requestCode, status: targetStatus },
            });
            continue;
          }

          if (!canTransitionPickupStatus(existing.status, targetStatus)) {
            results.push({
              idempotencyKey: op.idempotencyKey,
              status: "CONFLICT",
              message: `Server status is ${existing.status}; cannot transition to ${targetStatus}.`,
              serverData: {
                id: existing.id,
                requestCode: existing.requestCode,
                status: existing.status,
                updatedAt: existing.updatedAt.toISOString(),
              },
            });
            continue;
          }

          await db.$transaction(async (tx) => {
            await tx.producePickupRequest.updateMany({
              where: { id: existing.id, status: existing.status },
              data: { status: targetStatus },
            });
            await recordAuditLog(
              {
                actorUserId: actor.iamUserId,
                actorRoleCode: actor.roleCode ?? "COLLECTION_MANAGER",
                portalCode: "OPERATIONS",
                actionType: "OFFLINE_PICKUP_TRANSITION_SYNCED",
                entityType: "produce_pickup_requests",
                entityId: existing.id,
                previousState: { status: existing.status },
                newState: { status: targetStatus },
              },
              tx,
            );
          });

          results.push({
            idempotencyKey: op.idempotencyKey,
            status: "SYNCED",
            serverData: { requestCode: existing.requestCode, status: targetStatus },
          });
          continue;
        }

        if (op.operationType === "WEIGHMENT_RECORD") {
          if (!actor.permissions.has(PERMISSIONS.PRODUCE_WEIGHMENT_RECORD)) {
            results.push({
              idempotencyKey: op.idempotencyKey,
              status: "FAILED",
              message: "Missing weighment permission.",
            });
            continue;
          }

          const parsedWeigh = recordWeighmentSchema.safeParse({
            ...op.payload,
            idempotencyKey: op.idempotencyKey,
          });
          if (!parsedWeigh.success) {
            results.push({
              idempotencyKey: op.idempotencyKey,
              status: "FAILED",
              message: parsedWeigh.error.issues[0]?.message ?? "Invalid weighment payload.",
            });
            continue;
          }

          const hasCentreAccess = await canAccessCollectionCentre(
            actor,
            parsedWeigh.data.centreId,
          );
          if (!hasCentreAccess) {
            results.push({
              idempotencyKey: op.idempotencyKey,
              status: "FAILED",
              message: "Collection centre is outside your authorized scope.",
            });
            continue;
          }

          const existingColl = await db.produceCollection.findUnique({
            where: { idempotencyKey: op.idempotencyKey },
            select: { id: true, collectionCode: true, status: true },
          });
          if (existingColl) {
            results.push({
              idempotencyKey: op.idempotencyKey,
              status: "SYNCED",
              serverData: { collectionCode: existingColl.collectionCode },
            });
            continue;
          }

          const netGrams = calculateAndValidateNetGrams(
            parsedWeigh.data.grossWeightGrams,
            parsedWeigh.data.tareWeightGrams,
          );

          if (parsedWeigh.data.pickupRequestId) {
            const pickupReq = await db.producePickupRequest.findUnique({
              where: { id: parsedWeigh.data.pickupRequestId },
              select: { id: true, requestCode: true, status: true },
            });
            if (
              pickupReq &&
              ["ACCEPTED", "REJECTED", "CANCELLED"].includes(pickupReq.status)
            ) {
              results.push({
                idempotencyKey: op.idempotencyKey,
                status: "CONFLICT",
                message: `Pickup request ${pickupReq.requestCode} is already ${pickupReq.status} on the server.`,
                serverData: {
                  id: pickupReq.id,
                  requestCode: pickupReq.requestCode,
                  status: pickupReq.status,
                },
              });
              continue;
            }
          }

          const today = new Date();
          const collectionCode = `COLL-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
          const isRejected = parsedWeigh.data.preliminaryGrade === "REJECTED";

          await db.$transaction(async (tx) => {
            let session = await tx.produceCollectionSession.findFirst({
              where: { centreId: parsedWeigh.data.centreId, status: "OPEN" },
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
                  centreId: parsedWeigh.data.centreId,
                  seasonId: season.id,
                  openedByUserId: actor.iamUserId,
                  status: "OPEN",
                },
              });
            }

            const coll = await tx.produceCollection.create({
              data: {
                collectionCode,
                idempotencyKey: op.idempotencyKey,
                sessionId: session.id,
                centreId: parsedWeigh.data.centreId,
                collectorId: parsedWeigh.data.collectorId,
                recordedByUserId: actor.iamUserId,
                submissionMode: "OFFLINE_SYNC_WEIGHMENT",
                status: isRejected ? "REJECTED" : "VERIFIED",
                notes: parsedWeigh.data.notes ?? null,
              },
            });

            const item = await tx.produceCollectionItem.create({
              data: {
                collectionId: coll.id,
                productId: parsedWeigh.data.productId,
                declaredBagCount: parsedWeigh.data.bagCount,
                acceptedNetGrams: netGrams,
                preliminaryGrade: parsedWeigh.data.preliminaryGrade,
                status: isRejected ? "REJECTED" : "WEIGHED",
              },
            });

            await tx.produceWeighmentRecord.create({
              data: {
                collectionItemId: item.id,
                centreId: parsedWeigh.data.centreId,
                operatorUserId: actor.iamUserId,
                grossWeightGrams: BigInt(parsedWeigh.data.grossWeightGrams),
                tareWeightGrams: BigInt(parsedWeigh.data.tareWeightGrams),
                netWeightGrams: netGrams,
                bagCount: parsedWeigh.data.bagCount,
                isCurrent: true,
              },
            });

            if (parsedWeigh.data.createBatch && !isRejected) {
              const batch = await tx.produceBatch.create({
                data: {
                  batchCode: `BCH-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`,
                  productId: parsedWeigh.data.productId,
                  seasonId: session.seasonId,
                  centreId: parsedWeigh.data.centreId,
                  totalNetGrams: netGrams,
                  totalBags: parsedWeigh.data.bagCount,
                  status: "READY_FOR_QC",
                  createdByUserId: actor.iamUserId,
                },
              });
              await tx.produceBatchItem.create({
                data: {
                  batchId: batch.id,
                  collectionItemId: item.id,
                  allocatedGrams: netGrams,
                },
              });
            }

            if (parsedWeigh.data.pickupRequestId) {
              const claimed = await tx.producePickupRequest.updateMany({
                where: {
                  id: parsedWeigh.data.pickupRequestId,
                  status: { notIn: ["ACCEPTED", "REJECTED", "CANCELLED"] },
                },
                data: {
                  status: isRejected ? "REJECTED" : "ACCEPTED",
                  completedAt: today,
                  linkedCollectionId: coll.id,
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
                actionType: "OFFLINE_WEIGHMENT_SYNCED",
                entityType: "produce_collections",
                entityId: coll.id,
                newState: {
                  collectionCode: coll.collectionCode,
                  netWeightGrams: Number(netGrams),
                },
              },
              tx,
            );
          });

          results.push({
            idempotencyKey: op.idempotencyKey,
            status: "SYNCED",
            serverData: { collectionCode },
          });
        }
      } catch (opError) {
        if (opError instanceof AuthError && opError.statusCode === 409) {
          results.push({
            idempotencyKey: op.idempotencyKey,
            status: "CONFLICT",
            message: opError.message,
          });
        } else {
          results.push({
            idempotencyKey: op.idempotencyKey,
            status: "FAILED",
            message:
              opError instanceof Error ? opError.message : "Operation sync failed.",
          });
        }
      }
    }

    return NextResponse.json({ ok: true, results });
  } catch (error) {
    return handleAuthError(error);
  }
}
