import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthError, type AuthorizedActor } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import {
  assertValidPickupTransition,
  calculateAndValidateNetGrams,
  calculateGrossValuePaise,
} from "@/lib/produce/pickup-state-machine";

const mockGetAuthorizedActor = vi.fn<() => Promise<AuthorizedActor | null>>();

const mockTx = {
  producePickupRequest: {
    create: vi.fn(),
    updateMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  produceCollectionSession: {
    findFirst: vi.fn(),
    create: vi.fn(),
  },
  produceSeason: {
    findFirst: vi.fn(),
    create: vi.fn(),
  },
  produceCollection: {
    create: vi.fn(),
  },
  produceCollectionItem: {
    create: vi.fn(),
  },
  produceWeighmentRecord: {
    create: vi.fn(),
  },
  produceBatch: {
    create: vi.fn(),
  },
  produceBatchItem: {
    create: vi.fn(),
  },
  auditLog: {
    findFirst: vi.fn(),
    create: vi.fn(),
  },
};

const mockDb = {
  $transaction: vi.fn((cb: (tx: typeof mockTx) => unknown) => cb(mockTx)),
  producePickupRequest: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
  produceProduct: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
  geoCollectionCentre: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
  geoCommunity: {
    findUnique: vi.fn(),
  },
  communityCollector: {
    findUnique: vi.fn(),
  },
  produceCollection: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
  financeProcurementPrice: {
    findFirst: vi.fn(),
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

function makeActor(overrides: Partial<AuthorizedActor> = {}): AuthorizedActor {
  return {
    supabaseUserId: "supa-1",
    iamUserId: "user-1",
    userCode: "USR-000001",
    email: "collector@samagna.org",
    fullName: "Raimati Soren",
    accountStatus: "ACTIVE",
    canInteractiveLogin: true,
    assignmentId: "assign-1",
    roleId: "role-1",
    roleCode: "COLLECTOR",
    isTechAdminOnly: false,
    canApproveFinance: false,
    canResolveGrievance: false,
    permissions: new Set([
      PERMISSIONS.COMMUNITY_COLLECTION_SUBMIT,
      PERMISSIONS.COMMUNITY_COLLECTOR_VIEW_OWN,
    ]),
    scopes: [{ scopeType: "COMMUNITY", scopeEntityId: "comm-A" }],
    collectorId: "col-A",
    collectorCommunityId: "comm-A",
    representativeId: null,
    ...overrides,
  };
}

describe("Phase 3A Collector-to-Collection Workflow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.auditLog.findFirst.mockResolvedValue({ eventHash: "0".repeat(64) });
    mockTx.auditLog.create.mockResolvedValue({ id: "audit-1" });
  });

  it("validates pickup state transitions and weighment math", () => {
    expect(() => assertValidPickupTransition("SUBMITTED", "ACKNOWLEDGED")).not.toThrow();
    expect(() => assertValidPickupTransition("CANCELLED", "SCHEDULED")).toThrow(AuthError);
    expect(() => assertValidPickupTransition("ACCEPTED", "CANCELLED")).toThrow(AuthError);

    expect(calculateAndValidateNetGrams(25000, 1500)).toBe(BigInt(23500));
    expect(() => calculateAndValidateNetGrams(1000, 1000)).toThrow(AuthError);
    expect(() => calculateAndValidateNetGrams(1000, -10)).toThrow(AuthError);
    expect(calculateGrossValuePaise(BigInt(10000), BigInt(4500))).toBe(BigInt(45000));
  });

  it("creates persistent pickup request without creating a Batch and deduplicates by idempotencyKey", async () => {
    const collector = makeActor();
    mockGetAuthorizedActor.mockResolvedValue(collector);
    mockDb.producePickupRequest.findUnique.mockResolvedValueOnce(null);
    mockDb.produceProduct.findUnique.mockResolvedValueOnce({
      id: "11111111-1111-4111-8111-111111111111",
      isActive: true,
    });
    mockDb.geoCollectionCentre.findUnique.mockResolvedValueOnce({
      id: "22222222-2222-4222-8222-222222222222",
      status: "ACTIVE",
      communityId: "comm-A",
      blockId: "block-A",
      block: { districtId: "dist-A" },
    });

    const createdRow = {
      id: "req-1",
      requestCode: "PKP-12345678",
      status: "SUBMITTED",
      requestedQuantityGrams: BigInt(15000),
      preferredPickupDate: new Date("2026-12-15T00:00:00.000Z"),
      preferredWindow: "MORNING",
      notes: "2 sacks",
      photoStoragePath: null,
      scheduledFor: null,
      arrivedAt: null,
      completedAt: null,
      cancelledAt: null,
      cancellationReason: null,
      linkedCollectionId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mockTx.producePickupRequest.create.mockResolvedValueOnce(createdRow);

    const { POST } = await import("@/app/api/pickup-requests/route");
    const res = await POST(
      new NextRequest("http://localhost:3000/api/pickup-requests", {
        method: "POST",
        body: JSON.stringify({
          productId: "11111111-1111-4111-8111-111111111111",
          centreId: "22222222-2222-4222-8222-222222222222",
          requestedQuantityKg: 15,
          preferredPickupDate: "2026-12-15",
          preferredWindow: "MORNING",
          notes: "2 sacks",
          idempotencyKey: "idem-key-123456",
        }),
      }),
    );

    const json = await res.json();
    expect(res.status).toBe(201);
    expect(json.ok).toBe(true);
    expect(json.request.status).toBe("SUBMITTED");
    expect(mockTx.produceBatch.create).not.toHaveBeenCalled();
    expect(mockTx.auditLog.create).toHaveBeenCalledTimes(1);

    // Duplicate idempotency key returns deduplicated
    mockDb.producePickupRequest.findUnique.mockResolvedValueOnce(createdRow);
    const dupRes = await POST(
      new NextRequest("http://localhost:3000/api/pickup-requests", {
        method: "POST",
        body: JSON.stringify({
          productId: "11111111-1111-4111-8111-111111111111",
          centreId: "22222222-2222-4222-8222-222222222222",
          requestedQuantityKg: 15,
          preferredPickupDate: "2026-12-15",
          preferredWindow: "MORNING",
          idempotencyKey: "idem-key-123456",
        }),
      }),
    );
    const dupJson = await dupRes.json();
    expect(dupRes.status).toBe(200);
    expect(dupJson.deduplicated).toBe(true);
  });

  it("blocks cross-collector IDOR on cancel and restricts weighment to COLLECTION_MANAGER", async () => {
    const collectorA = makeActor({ collectorId: "col-A", iamUserId: "user-A" });
    mockGetAuthorizedActor.mockResolvedValueOnce(collectorA);
    mockDb.producePickupRequest.findUnique.mockResolvedValueOnce({
      id: "req-B",
      collectorId: "col-B",
      centreId: "centre-B",
      status: "SUBMITTED",
    });

    const { POST: cancelPost } = await import("@/app/api/pickup-requests/[id]/cancel/route");
    const cancelRes = await cancelPost(
      new NextRequest("http://localhost:3000/api/pickup-requests/req-B/cancel", {
        method: "POST",
        body: JSON.stringify({ reason: "Trying to cancel someone else" }),
      }),
      { params: Promise.resolve({ id: "req-B" }) },
    );
    expect(cancelRes.status).toBe(403);

    // Facilitator cannot record weighment
    const facilitator = makeActor({
      roleCode: "SHG_FACILITATOR",
      permissions: new Set([
        PERMISSIONS.COMMUNITY_COLLECTION_SUBMIT,
        PERMISSIONS.COMMUNITY_REPRESENTATIVE_ASSIST,
      ]),
    });
    mockGetAuthorizedActor.mockResolvedValueOnce(facilitator);

    const { POST: weighPost } = await import("@/app/api/collections/weighment/route");
    const weighRes = await weighPost(
      new NextRequest("http://localhost:3000/api/collections/weighment", {
        method: "POST",
        body: JSON.stringify({}),
      }),
    );
    expect(weighRes.status).toBe(403);
  });

  it("records digital weighment, generates receipt, and creates linked READY_FOR_QC batch", async () => {
    const manager = makeActor({
      roleCode: "COLLECTION_MANAGER",
      permissions: new Set([
        PERMISSIONS.PRODUCE_WEIGHMENT_RECORD,
        PERMISSIONS.PRODUCE_BATCH_QR_ISSUE,
      ]),
      scopes: [
        {
          scopeType: "COLLECTION_CENTRE",
          scopeEntityId: "22222222-2222-4222-8222-222222222222",
        },
      ],
    });
    mockGetAuthorizedActor.mockResolvedValue(manager);
    mockDb.produceCollection.findUnique.mockResolvedValueOnce(null);
    mockDb.communityCollector.findUnique.mockResolvedValueOnce({
      id: "33333333-3333-4333-8333-333333333333",
      collectorCode: "COL-001",
      displayAlias: "Raimati S.",
    });
    mockDb.produceProduct.findUnique.mockResolvedValueOnce({
      id: "11111111-1111-4111-8111-111111111111",
      productCode: "MAHUA",
      nameEn: "Dried Mahua",
    });
    mockDb.geoCollectionCentre.findUnique.mockResolvedValueOnce({
      id: "22222222-2222-4222-8222-222222222222",
      centreCode: "CTR-01",
      nameEn: "Badampahar Centre",
    });
    mockDb.producePickupRequest.findUnique.mockResolvedValueOnce({
      id: "44444444-4444-4444-8444-444444444444",
      collectorId: "33333333-3333-4333-8333-333333333333",
      centreId: "22222222-2222-4222-8222-222222222222",
      status: "SCHEDULED",
    });
    mockDb.financeProcurementPrice.findFirst.mockResolvedValueOnce({
      pricePaisePerKg: BigInt(4200),
      isOfficialVerified: true,
      programme: { name: "TDCCOL MSP", isOfficialGovtScheme: true },
    });
    mockTx.produceCollectionSession.findFirst.mockResolvedValueOnce({
      id: "sess-1",
      seasonId: "season-1",
    });
    mockTx.produceCollection.create.mockResolvedValueOnce({
      id: "coll-1",
      collectionCode: "COLL-AABBCCDD",
      status: "VERIFIED",
    });
    mockTx.produceCollectionItem.create.mockResolvedValueOnce({ id: "item-1" });
    mockTx.produceWeighmentRecord.create.mockResolvedValueOnce({
      id: "wgh-1",
      weighedAt: new Date("2026-12-12T10:00:00.000Z"),
    });
    mockTx.produceBatch.create.mockResolvedValueOnce({
      id: "batch-1",
      batchCode: "BCH-11223344",
      status: "READY_FOR_QC",
    });

    mockTx.producePickupRequest.updateMany.mockResolvedValueOnce({ count: 1 });

    const { POST: weighPost } = await import("@/app/api/collections/weighment/route");
    const res = await weighPost(
      new NextRequest("http://localhost:3000/api/collections/weighment", {
        method: "POST",
        body: JSON.stringify({
          pickupRequestId: "44444444-4444-4444-8444-444444444444",
          centreId: "22222222-2222-4222-8222-222222222222",
          collectorId: "33333333-3333-4333-8333-333333333333",
          productId: "11111111-1111-4111-8111-111111111111",
          grossWeightGrams: 20500,
          tareWeightGrams: 500,
          bagCount: 2,
          preliminaryGrade: "GRADE_A",
          createBatch: true,
          idempotencyKey: "weigh-idem-123456",
        }),
      }),
    );

    const json = await res.json();
    expect(res.status).toBe(201);
    expect(json.ok).toBe(true);
    expect(json.receipt.netWeightGrams).toBe(20000);
    expect(json.receipt.grossValuePaise).toBe(84000);
    expect(json.receipt.batchCode).toBe("BCH-11223344");
    expect(json.receipt.paymentStatus).toBe("PENDING_FINANCE_VERIFICATION");
    expect(mockTx.produceBatchItem.create).toHaveBeenCalledTimes(1);
    expect(mockTx.producePickupRequest.updateMany).toHaveBeenCalledTimes(1);
  });

  it("blocks same-community collector IDOR on GET /api/pickup-requests/[id] and concurrent weighment race", async () => {
    const collectorA = makeActor({
      collectorId: "col-A",
      collectorCommunityId: "comm-A",
    });
    mockGetAuthorizedActor.mockResolvedValueOnce(collectorA);
    mockDb.producePickupRequest.findUnique.mockResolvedValueOnce({
      id: "req-other",
      collectorId: "col-B",
      communityId: "comm-A",
      centreId: "centre-A",
      requestedQuantityGrams: BigInt(5000),
    });

    const { GET: getOne } = await import("@/app/api/pickup-requests/[id]/route");
    const idorRes = await getOne(
      new NextRequest("http://localhost:3000/api/pickup-requests/req-other"),
      { params: Promise.resolve({ id: "req-other" }) },
    );
    expect(idorRes.status).toBe(403);

    // Concurrent weighment claim failure returns 409
    const manager = makeActor({
      roleCode: "COLLECTION_MANAGER",
      permissions: new Set([PERMISSIONS.PRODUCE_WEIGHMENT_RECORD]),
      scopes: [
        {
          scopeType: "COLLECTION_CENTRE",
          scopeEntityId: "22222222-2222-4222-8222-222222222222",
        },
      ],
    });
    mockGetAuthorizedActor.mockResolvedValueOnce(manager);
    mockDb.produceCollection.findUnique.mockResolvedValueOnce(null);
    mockDb.communityCollector.findUnique.mockResolvedValueOnce({
      id: "33333333-3333-4333-8333-333333333333",
      collectorCode: "COL-001",
      displayAlias: "Raimati S.",
    });
    mockDb.produceProduct.findUnique.mockResolvedValueOnce({
      id: "11111111-1111-4111-8111-111111111111",
      productCode: "MAHUA",
      nameEn: "Dried Mahua",
    });
    mockDb.geoCollectionCentre.findUnique.mockResolvedValueOnce({
      id: "22222222-2222-4222-8222-222222222222",
      centreCode: "CTR-01",
      nameEn: "Badampahar Centre",
    });
    mockDb.producePickupRequest.findUnique.mockResolvedValueOnce({
      id: "44444444-4444-4444-8444-444444444444",
      collectorId: "33333333-3333-4333-8333-333333333333",
      centreId: "22222222-2222-4222-8222-222222222222",
      status: "SCHEDULED",
    });
    mockDb.financeProcurementPrice.findFirst.mockResolvedValueOnce(null);
    mockTx.produceCollectionSession.findFirst.mockResolvedValueOnce({
      id: "sess-1",
      seasonId: "season-1",
    });
    mockTx.produceCollection.create.mockResolvedValueOnce({
      id: "coll-2",
      collectionCode: "COLL-RACE0001",
      status: "VERIFIED",
    });
    mockTx.produceCollectionItem.create.mockResolvedValueOnce({ id: "item-2" });
    mockTx.produceWeighmentRecord.create.mockResolvedValueOnce({
      id: "wgh-2",
      weighedAt: new Date(),
    });
    mockTx.producePickupRequest.updateMany.mockResolvedValueOnce({ count: 0 });

    const { POST: weighPost } = await import("@/app/api/collections/weighment/route");
    const raceRes = await weighPost(
      new NextRequest("http://localhost:3000/api/collections/weighment", {
        method: "POST",
        body: JSON.stringify({
          pickupRequestId: "44444444-4444-4444-8444-444444444444",
          centreId: "22222222-2222-4222-8222-222222222222",
          collectorId: "33333333-3333-4333-8333-333333333333",
          productId: "11111111-1111-4111-8111-111111111111",
          grossWeightGrams: 10500,
          tareWeightGrams: 500,
          bagCount: 1,
          preliminaryGrade: "REJECTED",
          createBatch: true,
          idempotencyKey: "weigh-race-123456",
        }),
      }),
    );
    expect(raceRes.status).toBe(409);
    expect(mockTx.produceBatch.create).not.toHaveBeenCalled();
  });
});
