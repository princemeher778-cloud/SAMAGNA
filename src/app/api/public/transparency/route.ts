import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();

    const [
      latestSnapshot,
      totalVerifiedBatches,
      batchWeightAgg,
      activeCollectionCentres,
      activeDistricts,
      totalGrievances,
      resolvedGrievances,
    ] = await Promise.all([
      db.dashboardPublicAggregateSnapshot.findFirst({
        orderBy: { publishedAt: "desc" },
        select: {
          snapshotCode: true,
          periodStart: true,
          periodEnd: true,
          totalProduceGrams: true,
          activeBatchesCount: true,
          publishedAt: true,
          district: { select: { nameEn: true } },
          product: { select: { nameEn: true } },
        },
      }),
      db.produceBatch.count(),
      db.produceBatch.aggregate({ _sum: { totalNetGrams: true } }),
      db.geoCollectionCentre.count({ where: { status: "ACTIVE" } }),
      db.geoDistrict.count({ where: { isActive: true } }),
      db.grievanceCase.count(),
      db.grievanceCase.count({
        where: { status: { in: ["RESOLVED", "CLOSED"] } },
      }),
    ]);

    const totalNetGrams = Number(batchWeightAgg._sum.totalNetGrams ?? BigInt(0));
    const grievanceResolutionRate =
      totalGrievances > 0
        ? Math.round((resolvedGrievances / totalGrievances) * 100)
        : 0;

    return NextResponse.json({
      generatedAt: new Date().toISOString(),
      privacyNotice:
        "Aggregated public transparency view. Zero personal collector identifiers, contact details, or individual payouts are exposed.",
      aggregates: {
        totalVerifiedBatches,
        totalVerifiedNetGrams: totalNetGrams,
        totalVerifiedNetKg: Number((totalNetGrams / 1000).toFixed(2)),
        activeCollectionCentres,
        activeDistricts,
        totalGrievances,
        resolvedGrievances,
        grievanceResolutionRate,
      },
      latestSnapshot: latestSnapshot
        ? {
            snapshotCode: latestSnapshot.snapshotCode,
            periodStart: latestSnapshot.periodStart,
            periodEnd: latestSnapshot.periodEnd,
            totalProduceGrams: Number(latestSnapshot.totalProduceGrams ?? BigInt(0)),
            activeBatchesCount: latestSnapshot.activeBatchesCount,
            publishedAt: latestSnapshot.publishedAt,
            districtName: latestSnapshot.district?.nameEn ?? null,
            productName: latestSnapshot.product?.nameEn ?? null,
          }
        : null,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load public transparency aggregates." },
      { status: 500 },
    );
  }
}
