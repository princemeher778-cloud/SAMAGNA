import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sanitizeAuditState } from "@/lib/audit/audit-log";
import {
  AuthError,
  type AuthorizedActor,
} from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { requireResourceAccess } from "@/lib/auth/policies/resource-policy";
import { canAccessCommunity, canAccessDistrict } from "@/lib/auth/scope";
import { isServiceRole, resolveCanonicalRoleCode } from "@/lib/auth/roles";

const mockGetAuthorizedActor = vi.fn<() => Promise<AuthorizedActor | null>>();

const mockTx = {
  iamRoleRequest: {
    updateMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  iamUserRoleAssignment: {
    findFirst: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
  },
  iamUserAssignmentScope: {
    create: vi.fn(),
  },
  iamUser: {
    update: vi.fn(),
  },
  auditLog: {
    findFirst: vi.fn(),
    create: vi.fn(),
  },
};

const mockDb = {
  $transaction: vi.fn((cb: (tx: typeof mockTx) => unknown) => cb(mockTx)),
  iamRoleRequest: {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
  },
  iamRole: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
  geoCommunity: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
  geoCollectionCentre: {
    findUnique: vi.fn(),
  },
  produceCollection: {
    findUnique: vi.fn(),
  },
  auditLog: {
    findFirst: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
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
      if (!actor) {
        throw new actual.AuthError(401, "UNAUTHENTICATED", "Authentication is required.");
      }
      if (actor.accountStatus !== "ACTIVE" || !actor.canInteractiveLogin) {
        throw new actual.AuthError(403, "ACCOUNT_INACTIVE", "Account inactive.");
      }
      return actor;
    },
  };
});

function makeActor(overrides: Partial<AuthorizedActor> = {}): AuthorizedActor {
  return {
    supabaseUserId: "supa-1",
    iamUserId: "user-1",
    userCode: "USR-000001",
    email: "user@samagna.org",
    fullName: "Test User",
    accountStatus: "ACTIVE",
    canInteractiveLogin: true,
    assignmentId: "assign-1",
    roleId: "role-1",
    roleCode: "COLLECTOR",
    isTechAdminOnly: false,
    canApproveFinance: false,
    canResolveGrievance: false,
    permissions: new Set([PERMISSIONS.COMMUNITY_COLLECTOR_VIEW_OWN]),
    scopes: [{ scopeType: "COMMUNITY", scopeEntityId: "comm-A" }],
    collectorId: "coll-rec-1",
    collectorCommunityId: "comm-A",
    representativeId: null,
    ...overrides,
  };
}

describe("Phase 2 RBAC, Scope Isolation & Governance Security", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.auditLog.findFirst.mockResolvedValue({ eventHash: "prevhash".padEnd(64, "0") });
    mockTx.auditLog.create.mockResolvedValue({ id: "audit-1" });
  });

  it("denies unauthenticated and inactive users", async () => {
    mockGetAuthorizedActor.mockResolvedValueOnce(null);
    const { GET } = await import("@/app/api/admin/role-requests/route");
    const unauthRes = await GET(new NextRequest("http://localhost:3000/api/admin/role-requests"));
    expect(unauthRes.status).toBe(401);

    mockGetAuthorizedActor.mockResolvedValueOnce(
      makeActor({ accountStatus: "SUSPENDED", roleCode: "SUPER_ADMIN", permissions: new Set([PERMISSIONS.IAM_USERS_MANAGE]) }),
    );
    const suspendedRes = await GET(new NextRequest("http://localhost:3000/api/admin/role-requests"));
    expect(suspendedRes.status).toBe(403);
  });

  it("rejects unknown roles and prevents requesting AI_AUDIT_ENGINE", async () => {
    expect(resolveCanonicalRoleCode("NON_EXISTENT_ROLE")).toBeNull();
    expect(isServiceRole("AI_AUDIT_ENGINE")).toBe(true);

    mockGetAuthorizedActor.mockResolvedValue(makeActor());
    const { POST } = await import("@/app/api/onboarding/request-role/route");
    const res = await POST(
      new NextRequest("http://localhost:3000/api/onboarding/request-role", {
        method: "POST",
        body: JSON.stringify({
          requestedRole: "AI_AUDIT_ENGINE",
          scopeType: "COMMUNITY",
          justification: "Trying to request service role",
        }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("enforces community & district isolation and blocks cross-community IDOR", async () => {
    const communityAActor = makeActor({
      iamUserId: "collector-A",
      collectorId: "col-A",
      collectorCommunityId: "comm-A",
      scopes: [{ scopeType: "COMMUNITY", scopeEntityId: "comm-A" }],
    });

    expect(await canAccessCommunity(communityAActor, "comm-A")).toBe(true);
    expect(await canAccessCommunity(communityAActor, "comm-B")).toBe(false);
    expect(canAccessDistrict(communityAActor, "dist-1")).toBe(false);

    mockDb.produceCollection.findUnique.mockResolvedValue({
      id: "collection-B",
      centreId: "centre-B",
      collectorId: "col-B",
      collector: { communityId: "comm-B" },
    });
    mockDb.geoCollectionCentre.findUnique.mockResolvedValue({
      id: "centre-B",
      communityId: "comm-B",
      blockId: "block-B",
      block: { districtId: "dist-B" },
    });

    await expect(
      requireResourceAccess(communityAActor, "collection", "collection-B", "read"),
    ).rejects.toMatchObject({ statusCode: 403, code: "SCOPE_DENIED" });
  });

  it("prevents self-approval, unauthorized reviewers, and duplicate concurrent approvals", async () => {
    const adminActor = makeActor({
      iamUserId: "admin-1",
      roleCode: "SUPER_ADMIN",
      permissions: new Set([PERMISSIONS.IAM_USERS_MANAGE]),
      scopes: [{ scopeType: "STATE", scopeEntityId: "state-od" }],
    });

    // Self-approval blocked
    mockGetAuthorizedActor.mockResolvedValueOnce(adminActor);
    mockDb.iamRoleRequest.findUnique.mockResolvedValueOnce({
      id: "req-1",
      requestCode: "REQ-001",
      userId: "admin-1",
      status: "PENDING",
      requestedRoleId: "role-2",
      requestedScopeType: "COMMUNITY",
      requestedScopeEntityId: "comm-A",
      requestedRole: { roleCode: "COLLECTOR", isActive: true },
    });
    const { POST: approvePost } = await import("@/app/api/admin/role-requests/[id]/approve/route");
    const selfRes = await approvePost(
      new NextRequest("http://localhost:3000/api/admin/role-requests/req-1/approve", { method: "POST" }),
      { params: Promise.resolve({ id: "req-1" }) },
    );
    expect(selfRes.status).toBe(403);

    // Concurrent duplicate approval returns 409
    mockGetAuthorizedActor.mockResolvedValueOnce(adminActor);
    mockDb.iamRoleRequest.findUnique.mockResolvedValueOnce({
      id: "req-2",
      requestCode: "REQ-002",
      userId: "user-2",
      status: "PENDING",
      requestedRoleId: "role-2",
      requestedScopeType: "COMMUNITY",
      requestedScopeEntityId: "comm-A",
      requestedRole: { roleCode: "COLLECTOR", isActive: true },
    });
    mockTx.iamRoleRequest.updateMany.mockResolvedValueOnce({ count: 0 });
    const raceRes = await approvePost(
      new NextRequest("http://localhost:3000/api/admin/role-requests/req-2/approve", { method: "POST" }),
      { params: Promise.resolve({ id: "req-2" }) },
    );
    expect(raceRes.status).toBe(409);

    // Valid approval creates assignment, scope, and audit log
    mockGetAuthorizedActor.mockResolvedValueOnce(adminActor);
    mockDb.iamRoleRequest.findUnique.mockResolvedValueOnce({
      id: "req-3",
      requestCode: "REQ-003",
      userId: "user-3",
      status: "PENDING",
      requestedRoleId: "role-2",
      requestedScopeType: "COMMUNITY",
      requestedScopeEntityId: "comm-A",
      requestedRole: { roleCode: "COLLECTOR", isActive: true },
    });
    mockTx.iamRoleRequest.updateMany.mockResolvedValueOnce({ count: 1 });
    mockTx.iamUserRoleAssignment.findFirst.mockResolvedValueOnce(null);
    mockTx.iamUserRoleAssignment.create.mockResolvedValueOnce({ id: "assign-new" });
    mockTx.iamRoleRequest.update.mockResolvedValueOnce({ id: "req-3", status: "APPROVED" });

    const okRes = await approvePost(
      new NextRequest("http://localhost:3000/api/admin/role-requests/req-3/approve", { method: "POST" }),
      { params: Promise.resolve({ id: "req-3" }) },
    );
    expect(okRes.status).toBe(200);
    expect(mockTx.iamUserRoleAssignment.create).toHaveBeenCalledTimes(1);
    expect(mockTx.iamUserAssignmentScope.create).toHaveBeenCalledTimes(1);
    expect(mockTx.auditLog.create).toHaveBeenCalledTimes(1);
  });

  it("rejected requests do not create assignments and audit logs redact secrets", async () => {
    const adminActor = makeActor({
      iamUserId: "admin-1",
      roleCode: "SUPER_ADMIN",
      permissions: new Set([PERMISSIONS.IAM_USERS_MANAGE]),
      scopes: [{ scopeType: "STATE", scopeEntityId: "state-od" }],
    });

    mockGetAuthorizedActor.mockResolvedValueOnce(adminActor);
    mockDb.iamRoleRequest.findUnique.mockResolvedValueOnce({
      id: "req-4",
      requestCode: "REQ-004",
      userId: "user-4",
      status: "PENDING",
      requestedScopeType: "COMMUNITY",
      requestedScopeEntityId: "comm-A",
      requestedRole: { roleCode: "COLLECTOR" },
    });
    mockTx.iamRoleRequest.updateMany.mockResolvedValueOnce({ count: 1 });
    mockTx.iamRoleRequest.findUnique.mockResolvedValueOnce({ id: "req-4", status: "REJECTED" });

    const { POST: rejectPost } = await import("@/app/api/admin/role-requests/[id]/reject/route");
    const rejRes = await rejectPost(
      new NextRequest("http://localhost:3000/api/admin/role-requests/req-4/reject", {
        method: "POST",
        body: JSON.stringify({ rejectionReason: "Community code mismatch" }),
      }),
      { params: Promise.resolve({ id: "req-4" }) },
    );
    expect(rejRes.status).toBe(200);
    expect(mockTx.iamUserRoleAssignment.create).not.toHaveBeenCalled();
    expect(mockTx.auditLog.create).toHaveBeenCalledTimes(1);

    // Ordinary users cannot modify audit logs
    const ordinaryUser = makeActor({ permissions: new Set([PERMISSIONS.AUDIT_LOGS_READ]) });
    await expect(
      requireResourceAccess(ordinaryUser, "audit_log", "audit-1", "write"),
    ).rejects.toBeInstanceOf(AuthError);

    // Secret redaction in audit state
    const sanitized = sanitizeAuditState({
      fullName: "Sita",
      password: "secret-password",
      accessToken: "jwt-token",
      nested: { serviceRoleKey: "sb_secret_123" },
    }) as Record<string, unknown>;
    expect(sanitized.fullName).toBe("Sita");
    expect(sanitized.password).toBe("[REDACTED]");
    expect(sanitized.accessToken).toBe("[REDACTED]");
    expect((sanitized.nested as Record<string, unknown>).serviceRoleKey).toBe("[REDACTED]");
  });
});
