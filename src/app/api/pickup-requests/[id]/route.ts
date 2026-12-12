import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { handleAuthError } from "@/lib/auth/require-permission";
import {
  canAccessCollectionCentre,
  canAccessCommunity,
  hasStateWideScope,
} from "@/lib/auth/scope";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requireAuthenticatedUser();
    const { id } = await context.params;
    const db = getDb();

    const row = await db.producePickupRequest.findUnique({
      where: { id },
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
        linkedCollection: {
          select: { id: true, collectionCode: true, status: true, submittedAt: true },
        },
      },
    });

    if (!row) {
      return NextResponse.json({ error: "Pickup request not found." }, { status: 404 });
    }

    const isOwner = actor.collectorId === row.collectorId;
    if (actor.roleCode === "COLLECTOR") {
      if (!isOwner) {
        throw new AuthError(
          403,
          "SCOPE_DENIED",
          "You can only view your own pickup requests.",
        );
      }
    } else {
      const isGlobal =
        hasStateWideScope(actor) || actor.roleCode === "SUPER_ADMIN";
      const inCommunity = await canAccessCommunity(actor, row.communityId);
      const inCentre = await canAccessCollectionCentre(actor, row.centreId);

      if (!isOwner && !isGlobal && !inCommunity && !inCentre) {
        throw new AuthError(
          403,
          "SCOPE_DENIED",
          "You do not have access to this pickup request.",
        );
      }
    }

    return NextResponse.json({
      request: {
        ...row,
        requestedQuantityGrams: Number(row.requestedQuantityGrams),
        requestedQuantityKg: Number(row.requestedQuantityGrams) / 1000,
      },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
