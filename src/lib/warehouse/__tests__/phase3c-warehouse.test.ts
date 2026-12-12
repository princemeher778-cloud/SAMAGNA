import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthorizedActor } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { calculateShrinkageMetrics } from "@/lib/warehouse/shrinkage";

const mockGetAuthorizedActor = vi.fn<() => Promise<AuthorizedActor | null>>();

const mockTx = {
  warehouseInventory: {
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    upsert: vi.fn(),
  },
  warehouseInventoryMovement: {
    create: vi.fn(),
  },
  warehouseReceipt: {
    create: vi.fn(),
  },
  warehouseStockAdjustment: {
    create: vi.fn(),
  },
  warehouseStockReconciliation: {
    create: vi.fn(),
  },
  produceBatch: {
    update: vi.fn(),
  },
  auditLog: {
    findFirst: vi.fn(),
    create: vi.fn(),
  },
};

const mockDb = {
  $transaction: vi.fn((cb: (tx: typeof mockTx) => unknown) => cb(mockTx)),
  geoWarehouse: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
  produceBatch: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
  warehouseInventory: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
  warehouseInventoryMovement: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
};

vi.mock("@/lib/db", () => ({
  getDb: vi.fn(() => mockDb),
}));

vi.mock("@/lib/auth/authorization", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/auth/authorization")>();
  return {
    ...actual,
    getAuthorizedActor: () => mockGetAuthorizedActor(),
    requireAuthenticatedUser: async () => {
      const actor = await mockGetAuthorizedActor();
      if (!actor) throw new actual.AuthError(401, "UNAUTHENTICATED", "Auth required");
      return actor;
    },
  };
});

function makeWarehouseActor(overrides: Partial<AuthorizedActor> = {}): AuthorizedActor {
  return {
    supabaseUserId: "supa-wh",
    iamUserId: "user-wh",
    userCode: "USR-WH01",
    email: "wh@samagna.org",
    fullName: "Depot Manager",
    accountStatus: "ACTIVE",
    canInteractiveLogin: true,
    assignmentId: "assign-wh",
    roleId: "role-wh",
    roleCode: "WAREHOUSE_MANAGER",
    isTechAdminOnly: false,
    canApproveFinance: false,
    canResolveGrievance: false,
    permissions: new Set([
      PERMISSIONS.WAREHOUSE_RECEIPT_CONFIRM,
      PERMISSIONS.WAREHOUSE_STOCK_ALLOCATE,
    ]),
    scopes: [
      {
        scopeType: "WAREHOUSE",
        scopeEntityId: "55555555-5555-4555-8555-555555555555",
      },
    ],
    collectorId: null,
    collectorCommunityId: null,
    representativeId: null,
    ...overrides,
  };
}

describe("Phase 3C Warehouse, Shrinkage & Inventory Integrity", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.auditLog.findFirst.mockResolvedValue({ eventHash: "0".repeat(64) });
    mockTx.auditLog.create.mockResolvedValue({ id: "audit-1" });
  });

  it("calculates shrinkage variance and flags discrepancies above 2% or weight gain", () => {
    const withinThreshold = calculateShrinkageMetrics(BigInt(100000), BigInt(98500), 200);
    expect(withinThreshold.varianceGrams).toBe(BigInt(1500));
    expect(withinThreshold.shrinkagePercent).toBe(1.5);
    expect(withinThreshold.isDiscrepancyFlagged).toBe(false);

    const highShrinkage = calculateShrinkageMetrics(BigInt(100000), BigInt(95000), 200);
    expect(highShrinkage.varianceGrams).toBe(BigInt(5000));
    expect(highShrinkage.shrinkagePercent).toBe(5);
    expect(highShrinkage.unexplainedVarianceGrams).toBe(BigInt(3000));
    expect(highShrinkage.isDiscrepancyFlagged).toBe(true);

    const excessWeight = calculateShrinkageMetrics(BigInt(100000), BigInt(101000), 200);
    expect(excessWeight.isDiscrepancyFlagged).toBe(true);
  });

  it("records warehouse intake without modifying original batch weight and quarantines flagged shrinkage", async () => {
    mockGetAuthorizedActor.mockResolvedValueOnce(makeWarehouseActor());
    mockDb.warehouseInventoryMovement.findUnique.mockResolvedValueOnce(null);
    mockDb.produceBatch.findUnique.mockResolvedValueOnce({
      id: "66666666-6666-4666-8666-666666666666",
      batchCode: "BCH-WH001",
      productId: "prod-1",
      totalNetGrams: BigInt(100000),
      product: { id: "prod-1", allowableTransitShrinkageBps: 200 },
      shipmentItems: [],
    });
    mockDb.warehouseInventory.findUnique.mockResolvedValueOnce(null);
    mockTx.warehouseInventory.create.mockResolvedValueOnce({
      id: "inv-1",
      status: "QUARANTINED",
    });
    mockTx.warehouseInventoryMovement.create.mockResolvedValueOnce({ id: "mov-1" });

    const { POST } = await import("@/app/api/warehouse/intake/route");
    const res = await POST(
      new NextRequest("http://localhost:3000/api/warehouse/intake", {
        method: "POST",
        body: JSON.stringify({
          batchId: "66666666-6666-4666-8666-666666666666",
          warehouseId: "55555555-5555-4555-8555-555555555555",
          receivedNetGrams: 94000,
          receivedBags: 4,
          discrepancyReason: "Moisture evaporation during transit",
          idempotencyKey: "wh-intake-test-1234",
        }),
      }),
    );

    const json = await res.json();
    expect(res.status).toBe(201);
    expect(json.status).toBe("QUARANTINED");
    expect(json.shrinkage.originalNetGrams).toBe(100000);
    expect(json.shrinkage.receivedNetGrams).toBe(94000);
    expect(json.shrinkage.isDiscrepancyFlagged).toBe(true);
    // Original batch totalNetGrams must NOT be touched in produceBatch.update
    const batchUpdateCall = mockTx.produceBatch.update.mock.calls[0][0];
    expect(batchUpdateCall.data.totalNetGrams).toBeUndefined();
    expect(mockTx.auditLog.create).toHaveBeenCalledTimes(1);
  });

  it("prevents negative stock on dispatch and adjustment", async () => {
    mockGetAuthorizedActor.mockResolvedValue(makeWarehouseActor());
    mockDb.warehouseInventoryMovement.findUnique.mockResolvedValue(null);
    mockDb.warehouseInventory.findUnique.mockResolvedValue({
      id: "77777777-7777-4777-8777-777777777777",
      warehouseId: "55555555-5555-4555-8555-555555555555",
      onHandGrams: BigInt(10000),
      allocatedGrams: BigInt(2000),
      reservedGrams: BigInt(0),
      status: "AVAILABLE",
    });

    const { POST: transferPost } = await import("@/app/api/warehouse/transfers/route");
    const transferRes = await transferPost(
      new NextRequest("http://localhost:3000/api/warehouse/transfers", {
        method: "POST",
        body: JSON.stringify({
          sourceInventoryId: "77777777-7777-4777-8777-777777777777",
          mode: "DISPATCH",
          dispatchedGrams: 9000,
          idempotencyKey: "wh-xfer-over-1234",
        }),
      }),
    );
    expect(transferRes.status).toBe(409);

    const { POST: adjustPost } = await import("@/app/api/warehouse/adjustments/route");
    const adjRes = await adjustPost(
      new NextRequest("http://localhost:3000/api/warehouse/adjustments", {
        method: "POST",
        body: JSON.stringify({
          inventoryId: "77777777-7777-4777-8777-777777777777",
          adjustmentGrams: -9000,
          reason: "Attempted over-adjustment",
          idempotencyKey: "wh-adj-over-1234",
        }),
      }),
    );
    expect(adjRes.status).toBe(409);
  });

  it("rejects unauthorized roles and out-of-scope warehouses", async () => {
    const collector = makeWarehouseActor({
      roleCode: "COLLECTOR",
      permissions: new Set([PERMISSIONS.COMMUNITY_COLLECTION_SUBMIT]),
    });
    mockGetAuthorizedActor.mockResolvedValueOnce(collector);

    const { POST: intakePost } = await import("@/app/api/warehouse/intake/route");
    const unauthRes = await intakePost(
      new NextRequest("http://localhost:3000/api/warehouse/intake", {
        method: "POST",
        body: JSON.stringify({}),
      }),
    );
    expect(unauthRes.status).toBe(403);

    // Warehouse manager for WH-1 cannot access WH-2
    mockGetAuthorizedActor.mockResolvedValueOnce(makeWarehouseActor());
    const outOfScopeRes = await intakePost(
      new NextRequest("http://localhost:3000/api/warehouse/intake", {
        method: "POST",
        body: JSON.stringify({
          batchId: "66666666-6666-4666-8666-666666666666",
          warehouseId: "88888888-8888-4888-8888-888888888888",
          receivedNetGrams: 10000,
          receivedBags: 1,
          idempotencyKey: "wh-scope-deny-1234",
        }),
      }),
    );
    expect(outOfScopeRes.status).toBe(403);
  });

  it("returns 409 on concurrent transfer stock race", async () => {
    mockGetAuthorizedActor.mockResolvedValueOnce(makeWarehouseActor());
    mockDb.warehouseInventoryMovement.findUnique.mockResolvedValueOnce(null);
    mockDb.warehouseInventory.findUnique.mockResolvedValueOnce({
      id: "77777777-7777-4777-8777-777777777777",
      warehouseId: "55555555-5555-4555-8555-555555555555",
      onHandGrams: BigInt(10000),
      allocatedGrams: BigInt(0),
      reservedGrams: BigInt(0),
      status: "AVAILABLE",
    });
    mockTx.warehouseInventory.updateMany.mockResolvedValueOnce({ count: 0 });

    const { POST: transferPost } = await import("@/app/api/warehouse/transfers/route");
    const res = await transferPost(
      new NextRequest("http://localhost:3000/api/warehouse/transfers", {
        method: "POST",
        body: JSON.stringify({
          sourceInventoryId: "77777777-7777-4777-8777-777777777777",
          mode: "DISPATCH",
          dispatchedGrams: 5000,
          idempotencyKey: "wh-race-test-1234",
        }),
      }),
    );
    expect(res.status).toBe(409);
  });
});
