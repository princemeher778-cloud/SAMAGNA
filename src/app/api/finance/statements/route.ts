import { NextResponse } from "next/server";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { handleAuthError } from "@/lib/auth/require-permission";
import { getScopeIds, hasStateWideScope } from "@/lib/auth/scope";
import { getDb } from "@/lib/db";
import type { CanonicalRoleCode } from "@/lib/auth/roles";
import { computePayablePaise } from "@/lib/finance/validation";

const STATEMENT_ROLES: readonly CanonicalRoleCode[] = [
  "COLLECTOR",
  "FINANCE_INITIATOR",
  "FINANCE_APPROVER",
  "SUPERVISOR_ADMIN",
  "SUPER_ADMIN",
  "AUDIT_REVIEWER",
];

export async function GET() {
  try {
    const actor = await requireAuthenticatedUser();
    if (!actor.roleCode || !STATEMENT_ROLES.includes(actor.roleCode)) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to view financial statements.",
      );
    }

    const db = getDb();
    let whereClause: Record<string, unknown> = {};

    if (actor.roleCode === "COLLECTOR") {
      if (!actor.collectorId) {
        return NextResponse.json({
          statements: [],
          totals: {
            calculatedPaise: 0,
            payablePaise: 0,
            paidPaise: 0,
            pendingPaise: 0,
          },
        });
      }
      // Strict anti-IDOR: Collectors only ever see their own entitlements
      whereClause = { collectorId: actor.collectorId };
    } else if (!hasStateWideScope(actor) && actor.roleCode !== "SUPER_ADMIN") {
      const communityIds = getScopeIds(actor, "COMMUNITY");
      if (communityIds.length > 0) {
        whereClause = {
          collector: { communityId: { in: communityIds } },
        };
      }
    }

    const entitlements = await db.financeCollectorEntitlement.findMany({
      where: whereClause,
      orderBy: { calculatedAt: "desc" },
      take: 100,
      select: {
        id: true,
        entitlementCode: true,
        collectorId: true,
        acceptedNetGrams: true,
        ratePaisePerKg: true,
        grossEntitlementPaise: true,
        netEntitlementPaise: true,
        eligibilityStatus: true,
        paymentStatus: true,
        calculatedAt: true,
        collector: {
          select: {
            id: true,
            collectorCode: true,
            communityId: true,
          },
        },
        adjustments: {
          where: { status: "APPROVED" },
          select: { deltaPaise: true },
        },
        payoutRequests: {
          orderBy: { initiatedAt: "desc" },
          select: {
            id: true,
            payoutCode: true,
            payoutMethod: true,
            amountPaise: true,
            initiatedByUserId: true,
            status: true,
            initiatedAt: true,
            paymentRecords: {
              select: {
                id: true,
                paymentRef: true,
                amountPaise: true,
                paymentRail: true,
                externalUtrRef: true,
                status: true,
                confirmedAt: true,
              },
            },
          },
        },
      },
    });

    let totalCalculatedPaise = 0;
    let totalPayablePaise = 0;
    let totalPaidPaise = 0;

    const statements = entitlements.map((e) => {
      const calculatedPaise = Number(e.grossEntitlementPaise);
      const payablePaise = computePayablePaise(
        Number(e.netEntitlementPaise),
        e.adjustments.map((a) => Number(a.deltaPaise)),
      );
      const paidPaise = e.payoutRequests.reduce(
        (sum, req) =>
          sum +
          req.paymentRecords
            .filter((p) => p.status === "CONFIRMED")
            .reduce((pSum, p) => pSum + Number(p.amountPaise), 0),
        0,
      );
      const pendingPaise = Math.max(0, payablePaise - paidPaise);

      totalCalculatedPaise += calculatedPaise;
      totalPayablePaise += payablePaise;
      totalPaidPaise += paidPaise;

      return {
        id: e.id,
        entitlementCode: e.entitlementCode,
        collectorCode: e.collector.collectorCode,
        acceptedNetGrams: Number(e.acceptedNetGrams),
        ratePaisePerKg: Number(e.ratePaisePerKg),
        calculatedPaise,
        payablePaise,
        paidPaise,
        pendingPaise,
        eligibilityStatus: e.eligibilityStatus,
        paymentStatus: e.paymentStatus,
        calculatedAt: e.calculatedAt,
        payoutRequests: e.payoutRequests.map((req) => ({
          ...req,
          amountPaise: Number(req.amountPaise),
          paymentRecords: req.paymentRecords.map((p) => ({
            ...p,
            amountPaise: Number(p.amountPaise),
          })),
        })),
      };
    });

    return NextResponse.json({
      statements,
      totals: {
        calculatedPaise: totalCalculatedPaise,
        payablePaise: totalPayablePaise,
        paidPaise: totalPaidPaise,
        pendingPaise: Math.max(0, totalPayablePaise - totalPaidPaise),
      },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
