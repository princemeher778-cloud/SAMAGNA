import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthorizedActor } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import {
  generateBatchTagPdf,
  generateCollectionReceiptPdf,
} from "@/lib/pdf/documents";

const mockGetAuthorizedActor = vi.fn<() => Promise<AuthorizedActor | null>>();

const mockTx = {
  producePickupRequest: {
    create: vi.fn(),
    updateMany: vi.fn(),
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
  },
  produceProduct: {
    findUnique: vi.fn(),
  },
  geoCollectionCentre: {
    findUnique: vi.fn(),
  },
  produceBatchQrCode: {
    findUnique: vi.fn(),
  },
  produceCollection: {
    findUnique: vi.fn(),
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

function makeCollectorActor(): AuthorizedActor {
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
    permissions: new Set([PERMISSIONS.COMMUNITY_COLLECTION_SUBMIT]),
    scopes: [{ scopeType: "COMMUNITY", scopeEntityId: "comm-A" }],
    collectorId: "col-A",
    collectorCommunityId: "comm-A",
    representativeId: null,
  };
}

describe("Phase 3B Offline Sync, Public QR Verification & PDF Generators", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.auditLog.findFirst.mockResolvedValue({ eventHash: "0".repeat(64) });
    mockTx.auditLog.create.mockResolvedValue({ id: "audit-1" });
  });

  it("POST /api/sync handles idempotent replay, payload conflict, and out-of-scope rejection", async () => {
    mockGetAuthorizedActor.mockResolvedValue(makeCollectorActor());

    // 1. Idempotent replay (matching payload)
    mockDb.producePickupRequest.findUnique.mockResolvedValueOnce({
      id: "req-1",
      requestCode: "PKP-11111111",
      productId: "11111111-1111-4111-8111-111111111111",
      centreId: "22222222-2222-4222-8222-222222222222",
      requestedQuantityGrams: BigInt(10000),
      status: "SUBMITTED",
    });

    // 2. Payload conflict (same idempotencyKey, different quantity)
    mockDb.producePickupRequest.findUnique.mockResolvedValueOnce({
      id: "req-2",
      requestCode: "PKP-22222222",
      productId: "11111111-1111-4111-8111-111111111111",
      centreId: "22222222-2222-4222-8222-222222222222",
      requestedQuantityGrams: BigInt(20000),
      status: "SUBMITTED",
    });

    // 3. Unauthorized cancel (different collector)
    mockDb.producePickupRequest.findUnique.mockResolvedValueOnce({
      id: "req-3",
      collectorId: "col-OTHER",
      centreId: "centre-OTHER",
      status: "SUBMITTED",
    });

    const { POST } = await import("@/app/api/sync/route");
    const res = await POST(
      new NextRequest("http://localhost:3000/api/sync", {
        method: "POST",
        body: JSON.stringify({
          operations: [
            {
              idempotencyKey: "idem-replay-1234",
              operationType: "PICKUP_CREATE",
              payload: {
                productId: "11111111-1111-4111-8111-111111111111",
                centreId: "22222222-2222-4222-8222-222222222222",
                requestedQuantityKg: 10,
                preferredPickupDate: "2026-12-15",
                preferredWindow: "MORNING",
              },
            },
            {
              idempotencyKey: "idem-conflict-1234",
              operationType: "PICKUP_CREATE",
              payload: {
                productId: "11111111-1111-4111-8111-111111111111",
                centreId: "22222222-2222-4222-8222-222222222222",
                requestedQuantityKg: 15,
                preferredPickupDate: "2026-12-15",
                preferredWindow: "MORNING",
              },
            },
            {
              idempotencyKey: "idem-idor-1234",
              operationType: "PICKUP_CANCEL",
              payload: {
                requestId: "req-3",
                reason: "Attempted cross-collector cancel",
              },
            },
          ],
        }),
      }),
    );

    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.results).toHaveLength(3);
    expect(json.results[0].status).toBe("SYNCED");
    expect(json.results[1].status).toBe("CONFLICT");
    expect(json.results[2].status).toBe("FAILED");
  });

  it("GET /api/verify/[code] returns approved batch data with zero collector PII", async () => {
    mockDb.produceBatchQrCode.findUnique.mockResolvedValueOnce({
      id: "qr-1",
      status: "ACTIVE",
      qrPayloadToken: "safeToken123",
      issuedAt: new Date("2026-12-12T10:00:00.000Z"),
      batch: {
        batchCode: "BCH-99887766",
        totalNetGrams: BigInt(45000),
        totalBags: 3,
        status: "QC_PASSED",
        createdAt: new Date("2026-12-12T09:00:00.000Z"),
        product: {
          nameEn: "Wild Forest Honey",
          nameLocal: "Bana Mahu",
          category: { nameEn: "Apiculture" },
        },
        centre: {
          nameEn: "Badampahar Centre",
          centreCode: "CTR-01",
          block: {
            nameEn: "Kusumi",
            district: { nameEn: "Mayurbhanj" },
          },
        },
        qualityInspections: [
          {
            inspectedAt: new Date("2026-12-12T11:00:00.000Z"),
            overallGrade: "GRADE_A",
            status: "PASSED",
          },
        ],
      },
    });

    const { GET } = await import("@/app/api/verify/[code]/route");
    const res = await GET(
      new NextRequest("http://localhost:3000/api/verify/safeToken123"),
      { params: Promise.resolve({ code: "safeToken123" }) },
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.verified).toBe(true);
    expect(json.batchCode).toBe("BCH-99887766");
    expect(json.districtName).toBe("Mayurbhanj");
    expect(JSON.stringify(json)).not.toContain("collector");
    expect(JSON.stringify(json)).not.toContain("phone");
    expect(JSON.stringify(json)).not.toContain("bank");
    expect(JSON.stringify(json)).not.toContain("paise");
  });

  it("generates valid PDF streams for collection receipt and batch QR tag", async () => {
    const receiptPdf = await generateCollectionReceiptPdf({
      receiptNumber: "COLL-AABBCCDD",
      timestamp: "2026-12-12T10:00:00.000Z",
      centreName: "Badampahar Centre",
      centreCode: "CTR-01",
      collectorCode: "COL-001",
      productName: "Dried Mahua",
      preliminaryGrade: "GRADE_A",
      grossWeightGrams: 20500,
      tareWeightGrams: 500,
      netWeightGrams: 20000,
      bagCount: 2,
      appliedRatePerKgPaise: 4200,
      grossValuePaise: 84000,
      rateSource: "TDCCOL MSP",
      batchCode: "BCH-11223344",
    });

    const tagPdf = await generateBatchTagPdf({
      batchCode: "BCH-11223344",
      productName: "Dried Mahua",
      centreName: "Badampahar Centre",
      districtName: "Mayurbhanj",
      totalNetGrams: 20000,
      totalBags: 2,
      status: "READY_FOR_QC",
      verifyCode: "safeToken123",
      verifyUrl: "https://samagna.org/verify/safeToken123",
      issuedAt: "2026-12-12T10:00:00.000Z",
    });

    expect(Buffer.from(receiptPdf.slice(0, 5)).toString("ascii")).toBe("%PDF-");
    expect(receiptPdf.length).toBeGreaterThan(500);
    expect(Buffer.from(tagPdf.slice(0, 5)).toString("ascii")).toBe("%PDF-");
    expect(tagPdf.length).toBeGreaterThan(500);
  });

  it("GET /api/collections/[id]/receipt.pdf blocks another collector (anti-IDOR)", async () => {
    mockGetAuthorizedActor.mockResolvedValueOnce(makeCollectorActor());
    mockDb.produceCollection.findUnique.mockResolvedValueOnce({
      id: "coll-other",
      collectionCode: "COLL-OTHER",
      collectorId: "col-OTHER",
      centreId: "centre-A",
      collector: { id: "col-OTHER", collectorCode: "COL-OTHER" },
      centre: { id: "centre-A", centreCode: "CTR-A", nameEn: "Centre A" },
      items: [],
    });

    const { GET } = await import("@/app/api/collections/[id]/receipt.pdf/route");
    const res = await GET(
      new NextRequest("http://localhost:3000/api/collections/coll-other/receipt.pdf"),
      { params: Promise.resolve({ id: "coll-other" }) },
    );
    expect(res.status).toBe(403);
  });
});
