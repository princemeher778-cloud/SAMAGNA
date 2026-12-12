import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthorizedActor } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import {
  calculateCommissionPaise,
  calculateOrderTotalsPaise,
} from "@/lib/commerce/pricing";

const mockGetAuthorizedActor = vi.fn<() => Promise<AuthorizedActor | null>>();

const mockTx = {
  marketplaceListing: {
    updateMany: vi.fn(),
    update: vi.fn(),
  },
  marketplaceBuyer: {
    findUnique: vi.fn(),
    create: vi.fn(),
  },
  warehouseStockReservation: {
    create: vi.fn(),
    update: vi.fn(),
  },
  warehouseInventory: {
    update: vi.fn(),
  },
  marketplaceOrder: {
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  marketplaceOrderItem: {
    create: vi.fn(),
  },
  marketplaceOrderStatusEvent: {
    create: vi.fn(),
  },
  auditLog: {
    findFirst: vi.fn(),
    create: vi.fn(),
  },
};

const mockDb = {
  $transaction: vi.fn((cb: (tx: typeof mockTx) => unknown) => cb(mockTx)),
  marketplaceOrder: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
  marketplaceListing: {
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

function makeBuyerActor(userId = "buyer-user-A"): AuthorizedActor {
  return {
    supabaseUserId: `supa-${userId}`,
    iamUserId: userId,
    userCode: "USR-BUY01",
    email: "buyer@samagna.org",
    fullName: "Buyer User",
    accountStatus: "ACTIVE",
    canInteractiveLogin: true,
    assignmentId: "assign-b",
    roleId: "role-b",
    roleCode: "MARKETPLACE_BUYER",
    isTechAdminOnly: false,
    canApproveFinance: false,
    canResolveGrievance: false,
    permissions: new Set([PERMISSIONS.MARKETPLACE_ORDER_PLACE]),
    scopes: [],
    collectorId: null,
    collectorCommunityId: null,
    representativeId: null,
  };
}

describe("Phase 3D Commercial Ecosystem, Stock Integrity & Payment Verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.auditLog.findFirst.mockResolvedValue({ eventHash: "0".repeat(64) });
    mockTx.auditLog.create.mockResolvedValue({ id: "audit-1" });
  });

  it("computes deterministic integer-paise order totals and two-tier commissions", () => {
    const summary = calculateOrderTotalsPaise(
      [
        { quantityUnits: 3, unitPricePaise: BigInt(34050) },
        { quantityUnits: 2, unitPricePaise: BigInt(14500) },
      ],
      BigInt(5000),
    );
    expect(summary.subtotalPaise).toBe(BigInt(131150));
    expect(summary.totalPaise).toBe(BigInt(136150));

    const comm = calculateCommissionPaise(BigInt(100000), 250, 500);
    expect(comm.warehouseFeePaise).toBe(BigInt(2500));
    expect(comm.marketplaceFeePaise).toBe(BigInt(5000));
    expect(comm.netSellerPaise).toBe(BigInt(92500));
  });

  it("rejects orders exceeding available stock and prevents concurrent overselling", async () => {
    mockGetAuthorizedActor.mockResolvedValue(makeBuyerActor());
    mockDb.marketplaceOrder.findUnique.mockResolvedValue(null);
    mockDb.marketplaceListing.findUnique.mockResolvedValue({
      id: "11111111-1111-4111-8111-111111111111",
      sellerId: "seller-1",
      status: "PUBLISHED",
      minOrderUnits: 1,
      availableUnits: 5,
      unitWeightGrams: BigInt(1000),
      unitPricePaise: BigInt(25000),
      allocations: [{ stockAllocation: { id: "alloc-1", inventoryId: "inv-1" } }],
    });

    const { POST } = await import("@/app/api/commerce/orders/route");
    const overRes = await POST(
      new NextRequest("http://localhost:3000/api/commerce/orders", {
        method: "POST",
        body: JSON.stringify({
          listingId: "11111111-1111-4111-8111-111111111111",
          quantityUnits: 8,
          orderType: "B2C_RETAIL",
          idempotencyKey: "ord-over-123456",
        }),
      }),
    );
    expect(overRes.status).toBe(409);

    // Concurrent oversell inside transaction returns 409
    mockTx.marketplaceListing.updateMany.mockResolvedValueOnce({ count: 0 });
    const raceRes = await POST(
      new NextRequest("http://localhost:3000/api/commerce/orders", {
        method: "POST",
        body: JSON.stringify({
          listingId: "11111111-1111-4111-8111-111111111111",
          quantityUnits: 5,
          orderType: "B2C_RETAIL",
          idempotencyKey: "ord-race-123456",
        }),
      }),
    );
    expect(raceRes.status).toBe(409);
  });

  it("prevents buyers from self-confirming payment or cancelling another buyer's order", async () => {
    mockGetAuthorizedActor.mockResolvedValue(makeBuyerActor("buyer-user-A"));
    mockDb.marketplaceOrder.findUnique.mockResolvedValue({
      id: "ord-B",
      orderStatus: "PLACED",
      paymentStatus: "PENDING",
      buyer: { userId: "buyer-user-B" },
      seller: { ownerUserId: "seller-owner-1" },
      items: [],
    });

    const { POST } = await import("@/app/api/commerce/orders/[id]/status/route");

    // Buyer cannot verify payment
    const payRes = await POST(
      new NextRequest("http://localhost:3000/api/commerce/orders/ord-B/status", {
        method: "POST",
        body: JSON.stringify({
          action: "VERIFY_PAYMENT",
          paymentReference: "FAKE-REF",
        }),
      }),
      { params: Promise.resolve({ id: "ord-B" }) },
    );
    expect(payRes.status).toBe(403);

    // Buyer A cannot cancel Buyer B's order (anti-IDOR)
    const cancelRes = await POST(
      new NextRequest("http://localhost:3000/api/commerce/orders/ord-B/status", {
        method: "POST",
        body: JSON.stringify({ action: "CANCEL" }),
      }),
      { params: Promise.resolve({ id: "ord-B" }) },
    );
    expect(cancelRes.status).toBe(403);

    // Concurrent cancel race returns 409 and does not double-release stock
    mockGetAuthorizedActor.mockResolvedValueOnce(makeBuyerActor("buyer-user-B"));
    mockTx.marketplaceOrder.updateMany.mockResolvedValueOnce({ count: 0 });
    const raceCancelRes = await POST(
      new NextRequest("http://localhost:3000/api/commerce/orders/ord-B/status", {
        method: "POST",
        body: JSON.stringify({ action: "CANCEL" }),
      }),
      { params: Promise.resolve({ id: "ord-B" }) },
    );
    expect(raceCancelRes.status).toBe(409);
    expect(mockTx.marketplaceListing.update).not.toHaveBeenCalled();
  });
});
