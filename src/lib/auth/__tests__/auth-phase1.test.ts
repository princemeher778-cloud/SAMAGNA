import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sanitizeRedirectPath } from "../redirects";
import { isDbRoleAuthorizedForUiRole, mapDbRoleToUiRole } from "../roles";
import {
  forgotPasswordSchema,
  loginSchema,
  profileUpdateSchema,
  registerSchema,
  updatePasswordSchema,
} from "../validation";

const mockSignUp = vi.fn();
const mockSignInWithPassword = vi.fn();
const mockSignOut = vi.fn();
const mockGetUser = vi.fn();
const mockResetPasswordForEmail = vi.fn();
const mockUpdateUser = vi.fn();
const mockExchangeCodeForSession = vi.fn();

const mockTx = {
  iamAuthAccount: {
    findUnique: vi.fn(),
    upsert: vi.fn(),
  },
  iamUser: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
};

const mockDb = {
  $transaction: vi.fn((cb: (tx: typeof mockTx) => unknown) => cb(mockTx)),
  iamUserRoleAssignment: {
    findFirst: vi.fn(),
  },
  iamLoginAuditEvent: {
    create: vi.fn(),
  },
  iamUser: {
    update: vi.fn(),
  },
};

vi.mock("@/lib/supabase/config", () => ({
  isSupabaseAuthConfigured: vi.fn(() => true),
  getSupabasePublicConfig: vi.fn(() => ({
    url: "https://example.supabase.co",
    anonKey: "anon-key",
  })),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      signUp: mockSignUp,
      signInWithPassword: mockSignInWithPassword,
      signOut: mockSignOut,
      getUser: mockGetUser,
      resetPasswordForEmail: mockResetPasswordForEmail,
      updateUser: mockUpdateUser,
      exchangeCodeForSession: mockExchangeCodeForSession,
    },
  })),
}));

vi.mock("@/lib/db", () => ({
  getDb: vi.fn(() => mockDb),
}));

describe("Phase 1 Auth Validation, Redirects & Role Mapping", () => {
  it("validates registration payloads", () => {
    expect(
      registerSchema.safeParse({
        fullName: "Sita Majhi",
        email: "Sita@Example.ORG",
        password: "StrongPassword123",
      }).success,
    ).toBe(true);

    expect(
      registerSchema.safeParse({
        fullName: "A",
        email: "not-an-email",
        password: "short",
      }).success,
    ).toBe(false);
  });

  it("validates login, password reset, and profile schemas", () => {
    expect(loginSchema.safeParse({ email: "a@b.org", password: "x" }).success).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: "bad" }).success).toBe(false);
    expect(updatePasswordSchema.safeParse({ password: "1234567" }).success).toBe(false);
    expect(
      profileUpdateSchema.safeParse({
        fullName: "Sita Majhi",
        phoneE164: "+919876543210",
        preferredLocale: "or",
      }).success,
    ).toBe(true);
    expect(
      profileUpdateSchema.safeParse({ preferredLocale: "fr" }).success,
    ).toBe(false);
  });

  it("prevents open redirects in sanitizeRedirectPath", () => {
    expect(sanitizeRedirectPath("/dashboard/collector")).toBe("/dashboard/collector");
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/dashboard/profile");
    expect(sanitizeRedirectPath("//evil.com")).toBe("/dashboard/profile");
    expect(sanitizeRedirectPath("/\\evil.com")).toBe("/dashboard/profile");
    expect(sanitizeRedirectPath(null, "/login")).toBe("/login");
  });

  it("maps DB roles to UI roles and enforces role match", () => {
    expect(mapDbRoleToUiRole("QUALITY_INSPECTOR")).toBe("QA_INSPECTOR");
    expect(isDbRoleAuthorizedForUiRole("QUALITY_INSPECTOR", "QA_INSPECTOR")).toBe(true);
    expect(isDbRoleAuthorizedForUiRole("COLLECTOR", "QA_INSPECTOR")).toBe(false);
    expect(isDbRoleAuthorizedForUiRole(null, "COLLECTOR")).toBe(false);
  });
});

describe("Phase 1 Auth API Routes & Profile Sync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.DATABASE_URL = "postgresql://postgres:pass@localhost:5432/samagna";
  });

  it("POST /api/auth/register creates user and returns email confirmation state", async () => {
    mockSignUp.mockResolvedValue({
      data: {
        user: {
          id: "11111111-1111-1111-1111-111111111111",
          email: "sita@samagna.org",
          identities: [{ id: "id-1" }],
          user_metadata: { full_name: "Sita Majhi" },
        },
        session: null,
      },
      error: null,
    });
    mockTx.iamAuthAccount.findUnique.mockResolvedValue(null);
    mockTx.iamUser.findUnique.mockResolvedValue(null);
    mockTx.iamUser.create.mockResolvedValue({
      id: "iam-user-1",
      userCode: "USR-000001",
      email: "sita@samagna.org",
      fullName: "Sita Majhi",
      preferredLocale: "en",
      accountStatus: "ACTIVE",
    });

    const { POST } = await import("@/app/api/auth/register/route");
    const req = new NextRequest("http://localhost:3000/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        fullName: "Sita Majhi",
        email: "sita@samagna.org",
        password: "Password123!",
      }),
    });
    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.ok).toBe(true);
    expect(json.requiresEmailConfirmation).toBe(true);
    expect(mockTx.iamAuthAccount.upsert).toHaveBeenCalledTimes(1);
  });

  it("POST /api/auth/register rejects duplicate accounts with 409", async () => {
    mockSignUp.mockResolvedValue({
      data: {
        user: { id: "1111", identities: [] },
        session: null,
      },
      error: null,
    });

    const { POST } = await import("@/app/api/auth/register/route");
    const req = new NextRequest("http://localhost:3000/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        fullName: "Sita Majhi",
        email: "sita@samagna.org",
        password: "Password123!",
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(409);
  });

  it("POST /api/auth/login returns 401 for invalid credentials and 200 for valid user", async () => {
    mockSignInWithPassword.mockResolvedValueOnce({
      data: { user: null },
      error: { message: "Invalid login credentials" },
    });

    const { POST } = await import("@/app/api/auth/login/route");
    const badReq = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "sita@samagna.org", password: "wrong" }),
    });
    const badRes = await POST(badReq);
    expect(badRes.status).toBe(401);

    const supabaseUser = {
      id: "11111111-1111-1111-1111-111111111111",
      email: "sita@samagna.org",
      email_confirmed_at: "2026-01-01T00:00:00Z",
      user_metadata: { full_name: "Sita Majhi" },
    };
    mockSignInWithPassword.mockResolvedValueOnce({
      data: { user: supabaseUser },
      error: null,
    });
    mockGetUser.mockResolvedValue({ data: { user: supabaseUser }, error: null });
    mockTx.iamAuthAccount.findUnique.mockResolvedValue({
      user: {
        id: "iam-user-1",
        userCode: "USR-000001",
        email: "sita@samagna.org",
        emailVerified: new Date(),
        fullName: "Sita Majhi",
        fullNameLocal: null,
        phoneE164: null,
        preferredLocale: "en",
        accountStatus: "ACTIVE",
      },
    });
    mockDb.iamUserRoleAssignment.findFirst.mockResolvedValue({
      role: { roleCode: "QUALITY_INSPECTOR", isActive: true },
    });

    const okReq = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "sita@samagna.org", password: "Password123!" }),
    });
    const okRes = await POST(okReq);
    const okJson = await okRes.json();

    expect(okRes.status).toBe(200);
    expect(okJson.ok).toBe(true);
    expect(okJson.redirectTo).toBe("/dashboard/qa-inspector");
  });

  it("POST /api/auth/logout signs out cleanly", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { email: "sita@samagna.org" } } });
    mockSignOut.mockResolvedValue({ error: null });

    const { POST } = await import("@/app/api/auth/logout/route");
    const res = await POST();
    expect(res.status).toBe(200);
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });

  it("GET /auth/callback handles missing code, invalid recovery, and safe redirect", async () => {
    const { GET } = await import("@/app/auth/callback/route");

    const missingRes = await GET(
      new NextRequest("http://localhost:3000/auth/callback"),
    );
    expect(missingRes.headers.get("location")).toBe(
      "http://localhost:3000/login?error=missing_auth_code",
    );

    mockExchangeCodeForSession.mockResolvedValueOnce({
      data: { user: null },
      error: { message: "Expired" },
    });
    const expiredRes = await GET(
      new NextRequest("http://localhost:3000/auth/callback?code=bad&type=recovery"),
    );
    expect(expiredRes.headers.get("location")).toBe(
      "http://localhost:3000/reset-password?error=invalid_or_expired_link",
    );

    mockExchangeCodeForSession.mockResolvedValueOnce({
      data: {
        user: {
          id: "11111111-1111-1111-1111-111111111111",
          email: "sita@samagna.org",
          email_confirmed_at: "2026-01-01T00:00:00Z",
        },
      },
      error: null,
    });
    const okRes = await GET(
      new NextRequest(
        "http://localhost:3000/auth/callback?code=good&next=https://evil.com",
      ),
    );
    expect(okRes.headers.get("location")).toBe(
      "http://localhost:3000/dashboard/profile",
    );
  });

  it("GET and PATCH /api/me enforce authentication and update profile", async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null });
    const { GET, PATCH } = await import("@/app/api/me/route");

    const unauthRes = await GET();
    expect(unauthRes.status).toBe(401);

    const supabaseUser = {
      id: "11111111-1111-1111-1111-111111111111",
      email: "sita@samagna.org",
      email_confirmed_at: "2026-01-01T00:00:00Z",
    };
    mockGetUser.mockResolvedValue({ data: { user: supabaseUser }, error: null });
    mockTx.iamAuthAccount.findUnique.mockResolvedValue({
      user: {
        id: "iam-user-1",
        userCode: "USR-000001",
        email: "sita@samagna.org",
        emailVerified: new Date(),
        fullName: "Sita Majhi",
        fullNameLocal: null,
        phoneE164: null,
        preferredLocale: "en",
        accountStatus: "ACTIVE",
      },
    });
    mockDb.iamUserRoleAssignment.findFirst.mockResolvedValue(null);
    mockDb.iamUser.update.mockResolvedValue({
      id: "iam-user-1",
      fullName: "Sita Devi",
      fullNameLocal: "ସୀତା ଦେବୀ",
      phoneE164: "+919876543210",
      preferredLocale: "or",
    });

    const patchRes = await PATCH(
      new NextRequest("http://localhost:3000/api/me", {
        method: "PATCH",
        body: JSON.stringify({
          fullName: "Sita Devi",
          fullNameLocal: "ସୀତା ଦେବୀ",
          phoneE164: "+919876543210",
          preferredLocale: "or",
        }),
      }),
    );
    const patchJson = await patchRes.json();
    expect(patchRes.status).toBe(200);
    expect(patchJson.user.fullName).toBe("Sita Devi");
    expect(patchJson.user.preferredLocale).toBe("or");
  });
});
