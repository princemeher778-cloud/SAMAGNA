import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";

/**
 * Public, privacy-safe batch traceability endpoint.
 * NEVER returns collector names, phone numbers, personal IDs, bank info, or payout amounts.
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  const trimmedCode = code.trim();

  if (!trimmedCode || trimmedCode.length > 160) {
    return NextResponse.json({ error: "Invalid verification code." }, { status: 400 });
  }

  try {
    const db = getDb();
    const qrRecord = await db.produceBatchQrCode.findUnique({
      where: { qrPayloadToken: trimmedCode },
      include: {
        batch: {
          include: {
            product: {
              select: {
                nameEn: true,
                nameLocal: true,
                category: { select: { nameEn: true } },
              },
            },
            centre: {
              select: {
                nameEn: true,
                centreCode: true,
                block: {
                  select: {
                    nameEn: true,
                    district: { select: { nameEn: true } },
                  },
                },
              },
            },
            qualityInspections: {
              orderBy: { inspectedAt: "desc" },
              take: 1,
              select: {
                inspectedAt: true,
                overallGrade: true,
                status: true,
              },
            },
          },
        },
      },
    });

    if (!qrRecord || qrRecord.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Batch QR code not found or revoked." },
        { status: 404 },
      );
    }

    const b = qrRecord.batch;
    const latestInspection = b.qualityInspections[0] ?? null;

    const milestones = [
      {
        stage: "Collection Recorded & Verified",
        completed: true,
        timestamp: b.createdAt.toISOString(),
      },
      {
        stage: "Batch Aggregated",
        completed: true,
        timestamp: b.createdAt.toISOString(),
      },
      {
        stage: "Quality Checked",
        completed: Boolean(
          latestInspection ||
            ["QC_PASSED", "IN_TRANSIT", "RECEIVED_AT_WAREHOUSE", "STOCKED"].includes(
              b.status,
            ),
        ),
        timestamp: latestInspection?.inspectedAt.toISOString() ?? null,
      },
      {
        stage: "Stored / Processed",
        completed: ["RECEIVED_AT_WAREHOUSE", "STOCKED"].includes(b.status),
        timestamp: null,
      },
    ];

    return NextResponse.json({
      verified: true,
      batchCode: b.batchCode,
      productName: b.product.nameEn,
      productNameLocal: b.product.nameLocal,
      categoryName: b.product.category.nameEn,
      collectionCentreName: b.centre.nameEn,
      districtName: b.centre.block.district.nameEn,
      totalNetGrams: Number(b.totalNetGrams),
      totalBags: b.totalBags,
      status: b.status,
      qualityGrade: latestInspection?.overallGrade ?? null,
      createdAt: b.createdAt.toISOString(),
      verifiedAt: qrRecord.issuedAt.toISOString(),
      milestones,
    });
  } catch {
    return NextResponse.json(
      { error: "Verification service is currently unavailable." },
      { status: 503 },
    );
  }
}
