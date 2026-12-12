import { beforeEach, describe, expect, it, vi } from "vitest";
import { resolveNextShipmentStatus } from "@/lib/logistics/validation";
import { computePayablePaise } from "@/lib/finance/validation";

const { mockRequireAuthenticatedUser, mockDb } = vi.hoisted(() => ({
  mockRequireAuthenticatedUser: vi.fn(),
  mockDb: {
    produceBatch: {
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
    qualityStandard: { findFirst: vi.fn(), findUnique: vi.fn() },
    qualityInspection: { create: vi.fn() },
    qualityMoistureReading: { create: vi.fn() },
    qualityInspectionParameter: { create: vi.fn() },
    qualityVerificationDecision: { create: vi.fn() },
    financeCollectorEntitlement: { findMany: vi.fn() },
    financePayoutRequest: { findUnique: vi.fn(), updateMany: vi.fn() },
    financePayoutApproval: { create: vi.fn() },
    logisticsShipment: { findUnique: vi.fn(), update: vi.fn() },
    logisticsTrackingEvent: { create: vi.fn() },
    auditLog: { findFirst: vi.fn(), create: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/auth/authorization", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth/authorization")>(
    "@/lib/auth/authorization",
  );
  return {
    ...actual,
    requireAuthenticatedUser: mockRequireAuthenticatedUser,
  };
});

vi.mock("@/lib/db", () => ({
  getDb: () => mockDb,
}));

vi.mock("@/lib/audit/audit-log", () => ({
  recordAuditLog: vi.fn(),
}));

import { POST as postQualityInspection } from "@/app/api/quality/inspections/route";
import { GET as getFinanceStatements } from "@/app/api/finance/statements/route";
import { POST as postPayoutApprove } from "@/app/api/finance/payouts/[id]/approve/route";
import { POST as postShipmentEvent } from "@/app/api/logistics/shipments/[id]/events/route";

describe("Phase 4 — Quality Control, Collector Finance & Logistics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDb.$transaction.mockImplementation(async (fn: (tx: typeof mockDb) => unknown) =>
      fn(mockDb),
    );
  });

  it("restricts QC inspection creation to inspector/supervisor roles and transitions READY_FOR_QC -> QC_PASSED", async () => {
    const batchId = "11111111-1111-4111-8111-111111111111";

    mockRequireAuthenticatedUser.mockResolvedValueOnce({
      iamUserId: "u-collector",
      roleCode: "COLLECTOR",
      isTechAdminOnly: false,
      scopes: [],
    });
    const forbiddenRes = await postQualityInspection(
      new Request("http://localhost/api/quality/inspections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId,
          moisturePercent: 10.5,
          decision: "APPROVED",
        }),
      }),
    );
    expect(forbiddenRes.status).toBe(403);

    mockRequireAuthenticatedUser.mockResolvedValueOnce({
      iamUserId: "u-qc",
      roleCode: "QUALITY_INSPECTOR",
      isTechAdminOnly: false,
      scopes: [{ scopeType: "STATE", scopeId: null }],
    });
    mockDb.produceBatch.findUnique.mockResolvedValue({
      id: batchId,
      batchCode: "BATCH-001",
      productId: "prod-1",
      centreId: "centre-1",
      destinationWarehouseId: null,
      status: "READY_FOR_QC",
    });
    mockDb.qualityStandard.findFirst.mockResolvedValue({
      id: "std-1",
      maxMoistureBps: 1200,
    });
    mockDb.produceBatch.updateMany.mockResolvedValue({ count: 1 });
    mockDb.qualityInspection.create.mockResolvedValue({
      id: "insp-1",
      inspectionCode: "QC-100",
      status: "PASSED",
      overallGrade: "GRADE_A",
    });

    const okRes = await postQualityInspection(
      new Request("http://localhost/api/quality/inspections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId,
          moisturePercent: 10.5,
          decision: "APPROVED",
          overallGrade: "GRADE_A",
        }),
      }),
    );
    expect(okRes.status).toBe(201);
    const json = await okRes.json();
    expect(json.nextBatchStatus).toBe("QC_PASSED");
  });

  it("enforces Finance Maker-Checker (initiator cannot self-approve) and Collector statement anti-IDOR", async () => {
    expect(computePayablePaise(50000, [2500, -1000])).toBe(51500);

    // Anti-IDOR: COLLECTOR only queries their own collectorId
    mockRequireAuthenticatedUser.mockResolvedValueOnce({
      iamUserId: "u-col-1",
      roleCode: "COLLECTOR",
      collectorId: "col-999",
      isTechAdminOnly: false,
      scopes: [],
    });
    mockDb.financeCollectorEntitlement.findMany.mockResolvedValue([]);
    const stmtRes = await getFinanceStatements();
    expect(stmtRes.status).toBe(200);
    expect(mockDb.financeCollectorEntitlement.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { collectorId: "col-999" },
      }),
    );

    // Maker-Checker: Initiator trying to approve own payout -> 403
    const payoutId = "22222222-2222-4222-8222-222222222222";
    mockRequireAuthenticatedUser.mockResolvedValueOnce({
      iamUserId: "u-maker-checker",
      roleCode: "FINANCE_APPROVER",
      isTechAdminOnly: false,
      scopes: [],
    });
    mockDb.financePayoutRequest.findUnique.mockResolvedValue({
      id: payoutId,
      payoutCode: "PAY-001",
      initiatedByUserId: "u-maker-checker",
      status: "INITIATED",
      amountPaise: BigInt(50000),
    });

    const selfApproveRes = await postPayoutApprove(
      new Request("http://localhost/api/finance/payouts/x/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision: "APPROVED" }),
      }),
      { params: Promise.resolve({ id: payoutId }) },
    );
    expect(selfApproveRes.status).toBe(403);
  });

  it("enforces valid Logistics shipment transitions and centre/warehouse scope isolation", async () => {
    expect(resolveNextShipmentStatus("CREATED", "DISPATCHED")).toEqual({
      valid: true,
      nextStatus: "DISPATCHED",
    });
    expect(resolveNextShipmentStatus("CREATED", "ARRIVED_AT_WAREHOUSE").valid).toBe(
      false,
    );

    const shipmentId = "33333333-3333-4333-8333-333333333333";
    mockRequireAuthenticatedUser.mockResolvedValueOnce({
      iamUserId: "u-log-1",
      roleCode: "LOGISTICS_OPERATOR",
      isTechAdminOnly: false,
      scopes: [{ scopeType: "COLLECTION_CENTRE", scopeId: "centre-A" }],
    });
    mockDb.logisticsShipment.findUnique.mockResolvedValue({
      id: shipmentId,
      shipmentCode: "SHP-001",
      originCentreId: "centre-B",
      originWarehouseId: null,
      destinationWarehouseId: "wh-B",
      status: "CREATED",
    });

    const outOfScopeRes = await postShipmentEvent(
      new Request("http://localhost/api/logistics/shipments/x/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: "DISPATCHED",
          locationLabel: "Gate 1",
        }),
      }),
      { params: Promise.resolve({ id: shipmentId }) },
    );
    expect(outOfScopeRes.status).toBe(403);
  });
});
