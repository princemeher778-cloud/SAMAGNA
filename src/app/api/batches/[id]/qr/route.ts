import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import QRCode from "qrcode";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError } from "@/lib/auth/require-permission";
import { requireCollectionCentreAccess } from "@/lib/auth/scope";

async function resolveAuthorizedBatch(batchId: string) {
  const actor = await requireAuthenticatedUser();
  if (
    !actor.permissions.has(PERMISSIONS.PRODUCE_BATCH_QR_ISSUE) &&
    !actor.permissions.has(PERMISSIONS.PRODUCE_WEIGHMENT_RECORD) &&
    !actor.permissions.has(PERMISSIONS.DASHBOARD_SUPPLY_CHAIN_MONITOR_VIEW)
  ) {
    throw new AuthError(
      403,
      "FORBIDDEN",
      "You do not have permission to access batch QR tags.",
    );
  }

  const db = getDb();
  const batch = await db.produceBatch.findUnique({
    where: { id: batchId },
    include: {
      product: { select: { nameEn: true, productCode: true } },
      centre: { select: { nameEn: true, centreCode: true } },
      qrCodes: { where: { status: "ACTIVE" }, take: 1 },
    },
  });

  if (!batch) {
    throw new AuthError(404, "NOT_FOUND", "Batch not found.");
  }

  await requireCollectionCentreAccess(actor, batch.centreId);
  return { actor, batch, db };
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { batch } = await resolveAuthorizedBatch(id);
    const activeQr = batch.qrCodes[0] ?? null;

    if (!activeQr) {
      return NextResponse.json({
        batchCode: batch.batchCode,
        qrIssued: false,
      });
    }

    const verifyPath = `/verify/${activeQr.qrPayloadToken}`;
    const verifyUrl = `${request.nextUrl.origin}${verifyPath}`;
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      width: 240,
      margin: 1,
      color: { dark: "#102D20", light: "#FFFFFF" },
    });

    return NextResponse.json({
      batchCode: batch.batchCode,
      qrIssued: true,
      code: activeQr.qrPayloadToken,
      verifyPath,
      verifyUrl,
      qrDataUrl,
      issuedAt: activeQr.issuedAt.toISOString(),
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { actor, batch, db } = await resolveAuthorizedBatch(id);

    if (
      !actor.permissions.has(PERMISSIONS.PRODUCE_BATCH_QR_ISSUE) &&
      !actor.permissions.has(PERMISSIONS.PRODUCE_WEIGHMENT_RECORD)
    ) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to issue batch QR codes.",
      );
    }

    let activeQr = batch.qrCodes[0] ?? null;
    if (!activeQr) {
      const token = randomBytes(12).toString("base64url");
      activeQr = await db.$transaction(async (tx) => {
        const created = await tx.produceBatchQrCode.create({
          data: {
            batchId: batch.id,
            qrPayloadToken: token,
            qrVersion: 1,
            status: "ACTIVE",
            issuedByUserId: actor.iamUserId,
          },
        });

        await recordAuditLog(
          {
            actorUserId: actor.iamUserId,
            actorRoleCode: actor.roleCode ?? "COLLECTION_MANAGER",
            portalCode: "OPERATIONS",
            actionType: "BATCH_QR_ISSUED",
            entityType: "produce_batch_qr_codes",
            entityId: created.id,
            newState: {
              batchId: batch.id,
              batchCode: batch.batchCode,
              qrPayloadToken: token,
            },
          },
          tx,
        );
        return created;
      });
    }

    const verifyPath = `/verify/${activeQr.qrPayloadToken}`;
    const verifyUrl = `${request.nextUrl.origin}${verifyPath}`;
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      width: 240,
      margin: 1,
      color: { dark: "#102D20", light: "#FFFFFF" },
    });

    return NextResponse.json({
      ok: true,
      batchCode: batch.batchCode,
      code: activeQr.qrPayloadToken,
      verifyPath,
      verifyUrl,
      qrDataUrl,
      issuedAt: activeQr.issuedAt.toISOString(),
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
