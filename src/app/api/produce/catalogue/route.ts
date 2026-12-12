import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAuthenticatedUser } from "@/lib/auth/authorization";
import { handleAuthError } from "@/lib/auth/require-permission";
import { getScopeIds, hasStateWideScope } from "@/lib/auth/scope";

export async function GET() {
  try {
    const actor = await requireAuthenticatedUser();
    const db = getDb();
    const today = new Date();

    const products = await db.produceProduct.findMany({
      where: { isActive: true },
      include: {
        category: { select: { categoryCode: true, nameEn: true, nameLocal: true } },
        procurementPrices: {
          where: {
            effectiveFrom: { lte: today },
            OR: [{ effectiveTo: null }, { effectiveTo: { gte: today } }],
            programme: { status: "ACTIVE" },
          },
          include: {
            programme: {
              select: {
                programmeCode: true,
                name: true,
                sponsoringAgency: true,
                isOfficialGovtScheme: true,
              },
            },
          },
          orderBy: { effectiveFrom: "desc" },
          take: 1,
        },
      },
      orderBy: { nameEn: "asc" },
    });

    const isGlobal =
      hasStateWideScope(actor) || actor.roleCode === "SUPER_ADMIN";
    const centreIds = getScopeIds(actor, "COLLECTION_CENTRE");
    const communityIds = [
      ...getScopeIds(actor, "COMMUNITY"),
      ...(actor.collectorCommunityId ? [actor.collectorCommunityId] : []),
    ];
    const districtIds = getScopeIds(actor, "DISTRICT");

    const centres = await db.geoCollectionCentre.findMany({
      where: {
        status: "ACTIVE",
        ...(!isGlobal
          ? {
              OR: [
                ...(centreIds.length > 0 ? [{ id: { in: centreIds } }] : []),
                ...(communityIds.length > 0 ? [{ communityId: { in: communityIds } }] : []),
                ...(districtIds.length > 0
                  ? [{ block: { districtId: { in: districtIds } } }]
                  : []),
              ],
            }
          : {}),
      },
      select: {
        id: true,
        centreCode: true,
        nameEn: true,
        nameLocal: true,
        communityId: true,
        block: { select: { nameEn: true, district: { select: { nameEn: true } } } },
      },
      orderBy: { nameEn: "asc" },
    });

    return NextResponse.json({
      products: products.map((p) => {
        const latestPrice = p.procurementPrices[0] ?? null;
        return {
          id: p.id,
          productCode: p.productCode,
          slug: p.slug,
          nameEn: p.nameEn,
          nameLocal: p.nameLocal,
          defaultTareGrams: Number(p.defaultTareGrams),
          category: p.category,
          benchmarkRate: latestPrice
            ? {
                ratePerKgPaise: Number(latestPrice.pricePaisePerKg),
                effectiveFrom: latestPrice.effectiveFrom,
                sourceNotificationRef: latestPrice.sourceNotificationRef,
                programmeName: latestPrice.programme.name,
                sponsoringAgency: latestPrice.programme.sponsoringAgency,
                isOfficialGovtScheme:
                  latestPrice.isOfficialVerified &&
                  latestPrice.programme.isOfficialGovtScheme,
              }
            : null,
        };
      }),
      centres,
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
