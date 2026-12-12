import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError } from "@/lib/auth/require-permission";
import { requireCollectionCentreAccess } from "@/lib/auth/scope";
import { generateBatchTagPdf } from "@/lib/pdf/documents";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requireAuthenticatedUser();
    if (
      !actor.permissions.has(PERMISSIONS.PRODUCE_BATCH_QR_ISSUE) &&
      !actor.permissions.has(PERMISSIONS.PRODUCE_WEIGHMENT_RECORD) &&
      !actor.permissions.has(PERMISSIONS.DASHBOARD_SUPPLY_CHAIN_MONITOR_VIEW)
    ) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to generate batch tags.",
      );
    }

    const { id } = await context.params;
    const db = getDb();

    const batch = await db.produceBatch.findUnique({
      where: { id },
      include: {
        product: { select: { nameEn: true } },
        centre: {
          select: {
            nameEn: true,
            block: { select: { district: { select: { nameEn: true } } } },
          },
        },
        qrCodes: { where: { status: "ACTIVE" }, take: 1 },
      },
    });

    if (!batch) {
      return NextResponse.json({ error: "Batch not found." }, { status: 404 });
    }

    await requireCollectionCentreAccess(actor, batch.centreId);

    let activeQr = batch.qrCodes[0] ?? null;
    if (!activeQr) {
      activeQr = await db.produceBatchQrCode.create({
        data: {
          batchId: batch.id,
          qrPayloadToken: randomBytes(12).toString("base64url"),
          qrVersion: 1,
          status: "ACTIVE",
          issuedByUserId: actor.iamUserId,
        },
      });
    }

    const verifyUrl = `${request.nextUrl.origin}/verify/${activeQr.qrPayloadToken}`;
    const pdfBytes = await generateBatchTagPdf({
      batchCode: batch.batchCode,
      productName: batch.product.nameEn,
      centreName: batch.centre.nameEn,
      districtName: batch.centre.block.district.nameEn,
      totalNetGrams: Number(batch.totalNetGrams),
      totalBags: batch.totalBags,
      status: batch.status,
      verifyCode: activeQr.qrPayloadToken,
      verifyUrl,
      issuedAt: activeQr.issuedAt.toISOString(),
    });

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${batch.batchCode}-tag.pdf"`,
      },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
