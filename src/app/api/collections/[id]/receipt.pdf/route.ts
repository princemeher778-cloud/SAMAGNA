import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { handleAuthError } from "@/lib/auth/require-permission";
import { canAccessCollectionCentre, hasStateWideScope } from "@/lib/auth/scope";
import { calculateGrossValuePaise } from "@/lib/produce/pickup-state-machine";
import { generateCollectionReceiptPdf } from "@/lib/pdf/documents";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requireAuthenticatedUser();
    const { id } = await context.params;
    const db = getDb();

    const collection = await db.produceCollection.findUnique({
      where: { id },
      include: {
        collector: { select: { id: true, collectorCode: true } },
        centre: { select: { id: true, centreCode: true, nameEn: true } },
        items: {
          include: {
            product: { select: { id: true, nameEn: true } },
            weighments: { where: { isCurrent: true }, take: 1 },
            batchItems: {
              include: { batch: { select: { batchCode: true } } },
              take: 1,
            },
          },
          take: 1,
        },
      },
    });

    if (!collection) {
      return NextResponse.json({ error: "Collection not found." }, { status: 404 });
    }

    const isOwner = actor.collectorId === collection.collectorId;
    if (actor.roleCode === "COLLECTOR") {
      if (!isOwner) {
        throw new AuthError(
          403,
          "SCOPE_DENIED",
          "You can only download receipts for your own collections.",
        );
      }
    } else {
      const isGlobal =
        hasStateWideScope(actor) || actor.roleCode === "SUPER_ADMIN";
      const inCentre = await canAccessCollectionCentre(actor, collection.centreId);

      if (!isOwner && !isGlobal && !inCentre) {
        throw new AuthError(
          403,
          "SCOPE_DENIED",
          "You are not authorized to download this receipt.",
        );
      }
    }

    const item = collection.items[0];
    const weighment = item?.weighments[0];
    if (!item || !weighment) {
      return NextResponse.json(
        { error: "Weighment record not found for this collection." },
        { status: 404 },
      );
    }

    const activePrice = await db.financeProcurementPrice.findFirst({
      where: {
        productId: item.productId,
        effectiveFrom: { lte: weighment.weighedAt },
        OR: [{ effectiveTo: null }, { effectiveTo: { gte: weighment.weighedAt } }],
      },
      include: { programme: { select: { name: true } } },
      orderBy: { effectiveFrom: "desc" },
    });

    const ratePaise = activePrice?.pricePaisePerKg ?? BigInt(0);
    const grossValuePaise = calculateGrossValuePaise(
      weighment.netWeightGrams,
      ratePaise,
    );

    const pdfBytes = await generateCollectionReceiptPdf({
      receiptNumber: collection.collectionCode,
      timestamp: weighment.weighedAt.toISOString(),
      centreName: collection.centre.nameEn,
      centreCode: collection.centre.centreCode,
      collectorCode: collection.collector.collectorCode,
      productName: item.product.nameEn,
      preliminaryGrade: item.preliminaryGrade ?? "UNGRADED",
      grossWeightGrams: Number(weighment.grossWeightGrams),
      tareWeightGrams: Number(weighment.tareWeightGrams),
      netWeightGrams: Number(weighment.netWeightGrams),
      bagCount: weighment.bagCount,
      appliedRatePerKgPaise: Number(ratePaise),
      grossValuePaise: Number(grossValuePaise),
      rateSource: activePrice?.programme.name ?? "Rate pending configuration",
      batchCode: item.batchItems[0]?.batch.batchCode ?? null,
    });

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${collection.collectionCode}-receipt.pdf"`,
      },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
