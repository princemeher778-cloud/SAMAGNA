import { beforeEach, describe, expect, it, vi } from "vitest";
import { escapeCsvCell, toCsv } from "@/lib/reports/aggregations";

const { mockRequireAuthenticatedUser, mockDb } = vi.hoisted(() => ({
  mockRequireAuthenticatedUser: vi.fn(),
  mockDb: {
    dashboardPublicAggregateSnapshot: { findFirst: vi.fn() },
    produceBatch: { count: vi.fn(), aggregate: vi.fn() },
    geoCollectionCentre: { count: vi.fn() },
    geoDistrict: { count: vi.fn() },
    grievanceCase: {
      count: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    grievanceCategory: { findMany: vi.fn() },
    warehouseInventory: { aggregate: vi.fn() },
  },
}));

vi.mock("@/lib/auth/authorization", () => ({
  requireAuthenticatedUser: mockRequireAuthenticatedUser,
}));

vi.mock("@/lib/db", () => ({
  getDb: () => mockDb,
}));

import { GET as getPublicTransparency } from "@/app/api/public/transparency/route";
import { GET as getGrievances } from "@/app/api/grievances/route";
import { POST as postGrievanceAction } from "@/app/api/grievances/[id]/action/route";
import { POST as postMaitriyam } from "@/app/api/assistant/maitriyam/route";

describe("Phase 3E — Intelligence, Reporting, Grievances & Maitriyam", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("escapes CSV formula-injection payloads starting with =, +, -, @", () => {
    expect(escapeCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
    expect(escapeCsvCell("-1+1")).toBe("'-1+1");
    expect(escapeCsvCell("@HYPERLINK(\"http://evil\")")).toBe(
      `"'@HYPERLINK(""http://evil"")"`,
    );

    const csv = toCsv(["code", "note"], [{ code: "B-1", note: "=1+1" }]);
    expect(csv).toBe("code,note\r\nB-1,'=1+1");
  });

  it("public transparency endpoint returns aggregates without collector PII or payouts", async () => {
    mockDb.dashboardPublicAggregateSnapshot.findFirst.mockResolvedValue({
      snapshotCode: "SNAP-2026-01",
      periodStart: new Date("2026-01-01"),
      periodEnd: new Date("2026-01-31"),
      totalProduceGrams: BigInt(125000),
      activeBatchesCount: 4,
      publishedAt: new Date("2026-02-01"),
      district: { nameEn: "Kandhamal" },
      product: { nameEn: "Hill Broom" },
    });
    mockDb.produceBatch.count.mockResolvedValue(4);
    mockDb.produceBatch.aggregate.mockResolvedValue({
      _sum: { totalNetGrams: BigInt(125000) },
    });
    mockDb.geoCollectionCentre.count.mockResolvedValue(3);
    mockDb.geoDistrict.count.mockResolvedValue(2);
    mockDb.grievanceCase.count.mockResolvedValueOnce(10).mockResolvedValueOnce(8);

    const res = await getPublicTransparency();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.aggregates.totalVerifiedBatches).toBe(4);
    expect(json.aggregates.totalVerifiedNetKg).toBe(125);
    expect(json.aggregates.grievanceResolutionRate).toBe(80);
    const serialized = JSON.stringify(json);
    expect(serialized).not.toContain("publishedByUserId");
    expect(serialized).not.toContain("collectorId");
    expect(serialized).not.toContain("totalPaidPaise");
  });

  it("enforces anti-IDOR on GET /api/grievances for non-officer roles", async () => {
    mockRequireAuthenticatedUser.mockResolvedValue({
      iamUserId: "11111111-1111-4111-8111-111111111111",
      roleCode: "COLLECTOR",
      isTechAdminOnly: false,
      scopes: [],
    });
    mockDb.grievanceCase.findMany.mockResolvedValue([]);
    mockDb.grievanceCategory.findMany.mockResolvedValue([]);

    const res = await getGrievances();
    expect(res.status).toBe(200);
    expect(mockDb.grievanceCase.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { submittedByUserId: "11111111-1111-4111-8111-111111111111" },
      }),
    );
  });

  it("blocks submitter self-resolution and SUPER_ADMIN resolution on grievances", async () => {
    const caseId = "22222222-2222-4222-8222-222222222222";
    mockDb.grievanceCase.findUnique.mockResolvedValue({
      id: caseId,
      grievanceCode: "GRV-1",
      submittedByUserId: "33333333-3333-4333-8333-333333333333",
      againstUserId: null,
      districtId: null,
      status: "INVESTIGATING",
      resolutions: [],
    });

    // Submitter trying to resolve their own grievance -> 403
    mockRequireAuthenticatedUser.mockResolvedValue({
      iamUserId: "33333333-3333-4333-8333-333333333333",
      roleCode: "GRIEVANCE_OFFICER",
      isTechAdminOnly: false,
      scopes: [],
    });

    const selfRes = await postGrievanceAction(
      new Request("http://localhost/api/grievances/x/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "RESOLVE",
          notes: "Self-resolving my own case",
        }),
      }),
      { params: Promise.resolve({ id: caseId }) },
    );
    expect(selfRes.status).toBe(403);

    // SUPER_ADMIN (isTechAdminOnly) blocked per grievance independence rule -> 403
    mockRequireAuthenticatedUser.mockResolvedValue({
      iamUserId: "44444444-4444-4444-8444-444444444444",
      roleCode: "SUPER_ADMIN",
      isTechAdminOnly: true,
      scopes: { districts: [], centres: [], warehouses: [] },
    });

    const superAdminRes = await postGrievanceAction(
      new Request("http://localhost/api/grievances/x/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "RESOLVE",
          notes: "Tech admin trying to resolve",
        }),
      }),
      { params: Promise.resolve({ id: caseId }) },
    );
    expect(superAdminRes.status).toBe(403);
  });

  it("Maitriyam refuses to speculate on government MSP/policy and enforces warehouse scope", async () => {
    mockRequireAuthenticatedUser.mockResolvedValue({
      iamUserId: "55555555-5555-4555-8555-555555555555",
      roleCode: "COLLECTOR",
      isTechAdminOnly: false,
      scopes: [],
    });

    const mspRes = await postMaitriyam(
      new Request("http://localhost/api/assistant/maitriyam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "What is the new TRIFED MSP policy?" }),
      }),
    );
    expect(mspRes.status).toBe(200);
    const mspJson = await mspRes.json();
    expect(mspJson.intent).toBe("POLICY_GUARDRAIL");
    expect(mspJson.reply).toContain("cannot speculate");

    const stockRes = await postMaitriyam(
      new Request("http://localhost/api/assistant/maitriyam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "Show warehouse stock summary" }),
      }),
    );
    expect(stockRes.status).toBe(200);
    const stockJson = await stockRes.json();
    expect(stockJson.intent).toBe("SCOPE_RESTRICTED");
  });
});
