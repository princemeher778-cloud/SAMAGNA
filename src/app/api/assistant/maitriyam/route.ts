import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/authorization";
import { handleAuthError } from "@/lib/auth/require-permission";
import { getScopeIds, hasStateWideScope } from "@/lib/auth/scope";
import { getDb } from "@/lib/db";
import { maitriyamQuerySchema } from "@/lib/reports/validation";

const WAREHOUSE_ROLES = new Set([
  "WAREHOUSE_MANAGER",
  "SUPERVISOR_ADMIN",
  "SUPER_ADMIN",
  "AUDIT_REVIEWER",
  "COLLECTION_MANAGER",
]);

const POLICY_SPECULATION_KEYWORDS = [
  "msp",
  "minimum support price",
  "government policy",
  "trifed",
  "tdccol",
  "gazette",
  "subsidy",
  "scheme",
  "new law",
  "legal rule",
];

export async function POST(request: Request) {
  try {
    const actor = await requireAuthenticatedUser();
    const body = await request.json().catch(() => null);
    const parsed = maitriyamQuerySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid question (2–500 characters)." },
        { status: 400 },
      );
    }

    const q = parsed.data.query.toLowerCase();
    const db = getDb();

    // Guardrail: never fabricate government policy, MSP changes, or unverified rules
    if (POLICY_SPECULATION_KEYWORDS.some((kw) => q.includes(kw))) {
      return NextResponse.json({
        intent: "POLICY_GUARDRAIL",
        grounded: true,
        reply:
          "I cannot speculate on or confirm external government policy changes, official Minimum Support Price (MSP) revisions, or legal notifications. Please refer to official Odisha Forest Department, TRIFED, or TDCCOL notifications for authoritative policy updates. I can only report procurement rates currently recorded inside SAMAGNA.",
        records: [],
      });
    }

    // Intent 1: My / scoped pending pickups
    if (q.includes("pickup") || q.includes("collection") || q.includes("request")) {
      const centreIds = getScopeIds(actor, "COLLECTION_CENTRE");
      const pickupWhere = actor.collectorId
        ? { collectorId: actor.collectorId }
        : !hasStateWideScope(actor) && centreIds.length > 0
          ? { centreId: { in: centreIds } }
          : {};

      const pickups = await db.producePickupRequest.findMany({
        where: pickupWhere,
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          requestCode: true,
          status: true,
          requestedQuantityGrams: true,
          preferredPickupDate: true,
          product: { select: { nameEn: true } },
        },
      });

      return NextResponse.json({
        intent: "PICKUP_STATUS",
        grounded: true,
        reply:
          pickups.length === 0
            ? "No pickup requests were found in your current SAMAGNA scope."
            : `Found ${pickups.length} recent pickup request(s) in your scope: ${pickups
                .map(
                  (p) =>
                    `${p.requestCode} (${p.product.nameEn}, ${(Number(p.requestedQuantityGrams) / 1000).toFixed(1)} kg — ${p.status})`,
                )
                .join("; ")}.`,
        records: pickups,
      });
    }

    // Intent 2: Recorded SAMAGNA procurement rates
    if (q.includes("rate") || q.includes("price") || q.includes("catalogue")) {
      const now = new Date();
      const prices = await db.financeProcurementPrice.findMany({
        where: {
          effectiveFrom: { lte: now },
          OR: [{ effectiveTo: null }, { effectiveTo: { gte: now } }],
        },
        orderBy: { effectiveFrom: "desc" },
        take: 6,
        select: {
          pricePaisePerKg: true,
          sourceNotificationRef: true,
          isOfficialVerified: true,
          product: { select: { nameEn: true, productCode: true } },
        },
      });

      const formatted = prices.map((p) => ({
        product: p.product.nameEn,
        code: p.product.productCode,
        rateInrPerKg: Number(p.pricePaisePerKg) / 100,
        sourceRef: p.sourceNotificationRef,
        verified: p.isOfficialVerified,
      }));

      return NextResponse.json({
        intent: "PROCUREMENT_RATES",
        grounded: true,
        reply:
          formatted.length === 0
            ? "No active procurement prices are currently recorded in SAMAGNA."
            : `Active SAMAGNA procurement rates: ${formatted
                .map((r) => `${r.product}: ₹${r.rateInrPerKg.toFixed(2)}/kg (Ref: ${r.sourceRef})`)
                .join("; ")}.`,
        records: formatted,
      });
    }

    // Intent 3: Warehouse stock summary (role-gated)
    if (q.includes("warehouse") || q.includes("stock") || q.includes("inventory")) {
      if (!actor.roleCode || !WAREHOUSE_ROLES.has(actor.roleCode)) {
        return NextResponse.json({
          intent: "SCOPE_RESTRICTED",
          grounded: true,
          reply:
            "Warehouse stock summaries are restricted to warehouse, collection management, audit, and supervisor roles within their assigned scope.",
          records: [],
        });
      }

      const warehouseIds = getScopeIds(actor, "WAREHOUSE");
      const warehouseWhere =
        !hasStateWideScope(actor) && warehouseIds.length > 0
          ? { warehouseId: { in: warehouseIds } }
          : {};

      const stockAgg = await db.warehouseInventory.aggregate({
        where: warehouseWhere,
        _sum: {
          onHandGrams: true,
          allocatedGrams: true,
          reservedGrams: true,
        },
        _count: { _all: true },
      });

      const onHandKg = Number(stockAgg._sum.onHandGrams ?? BigInt(0)) / 1000;
      return NextResponse.json({
        intent: "WAREHOUSE_STOCK",
        grounded: true,
        reply: `Your scoped warehouse inventory currently tracks ${stockAgg._count._all} stock line(s) totalling ${onHandKg.toFixed(2)} kg on hand.`,
        records: [
          {
            stockLines: stockAgg._count._all,
            onHandKg: Number(onHandKg.toFixed(2)),
          },
        ],
      });
    }

    // Intent 4: My grievances
    if (q.includes("grievance") || q.includes("complaint") || q.includes("appeal")) {
      const cases = await db.grievanceCase.findMany({
        where: { submittedByUserId: actor.iamUserId },
        orderBy: { submittedAt: "desc" },
        take: 5,
        select: {
          grievanceCode: true,
          status: true,
          submittedAt: true,
        },
      });

      return NextResponse.json({
        intent: "MY_GRIEVANCES",
        grounded: true,
        reply:
          cases.length === 0
            ? "You have no submitted grievance cases on record."
            : `Your recent grievances: ${cases
                .map((c) => `${c.grievanceCode} (${c.status})`)
                .join("; ")}.`,
        records: cases,
      });
    }

    // Intent 5: Workflow help (offline sync, QR verification, filing grievance)
    if (
      q.includes("offline") ||
      q.includes("sync") ||
      q.includes("qr") ||
      q.includes("verify") ||
      q.includes("help") ||
      q.includes("how")
    ) {
      return NextResponse.json({
        intent: "WORKFLOW_GUIDANCE",
        grounded: true,
        reply:
          "SAMAGNA Workflow Guide: (1) Offline Sync: Field forms save locally in IndexedDB when offline and automatically upload via Sync Now once connected, preserving conflicts for manual review. (2) QR Verification: Every verified batch issues a printable tag linking to /verify/[code] with public origin & weight data only. (3) Grievances: Any authenticated user can file a confidential grievance in the Grievance Portal and appeal a resolution if needed.",
        records: [],
      });
    }

    const roleLabel = (actor.roleCode ?? "USER").replace(/_/g, " ");
    return NextResponse.json({
      intent: "CAPABILITIES",
      grounded: true,
      reply: `Hello! As ${roleLabel}, you can ask me about: "my pending pickups", "active procurement rates", "my grievances", "offline sync or QR help"${actor.roleCode && WAREHOUSE_ROLES.has(actor.roleCode) ? ', or "warehouse stock summary"' : ""}.`,
      records: [],
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
