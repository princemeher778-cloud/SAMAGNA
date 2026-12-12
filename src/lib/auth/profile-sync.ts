import type { User as SupabaseUser } from "@supabase/supabase-js";
import { getDb } from "@/lib/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseAuthConfigured } from "@/lib/supabase/config";
import { mapDbRoleToUiRole } from "@/lib/auth/roles";
import type { UserRole } from "@/types/auth";

export interface VerifiedAppUser {
  supabaseUserId: string;
  iamUserId: string | null;
  userCode: string | null;
  email: string;
  emailVerified: boolean;
  fullName: string;
  fullNameLocal: string | null;
  phoneE164: string | null;
  preferredLocale: "en" | "or";
  accountStatus: string;
  dbRoleCode: string | null;
  uiRole: UserRole | null;
  dbConnected: boolean;
}

function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && !url.includes("<DB_PASSWORD>") && !url.includes("<REGION>"));
}

function buildSafeUsername(email: string | undefined, supabaseUserId: string): string {
  const localPart = (email?.split("@")[0] ?? "member")
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 60);
  const suffix = supabaseUserId.replace(/-/g, "").slice(0, 8);
  return `${localPart || "member"}_${suffix}`;
}

/**
 * Idempotently links a Supabase Auth user to `iam_users` and `iam_auth_accounts`.
 * Never trusts browser-supplied roles or user IDs.
 */
export async function ensureIamUserForSupabaseAuth(
  supabaseUser: SupabaseUser,
  overrideFullName?: string,
) {
  if (!isDatabaseConfigured()) {
    return null;
  }

  const db = getDb();
  const normalizedEmail = supabaseUser.email?.trim().toLowerCase() ?? null;
  const emailVerifiedDate = supabaseUser.email_confirmed_at
    ? new Date(supabaseUser.email_confirmed_at)
    : null;
  const metadataName =
    typeof supabaseUser.user_metadata?.full_name === "string"
      ? supabaseUser.user_metadata.full_name.trim()
      : "";
  const resolvedName =
    overrideFullName?.trim() ||
    metadataName ||
    normalizedEmail?.split("@")[0] ||
    "SAMAGNA Member";

  return db.$transaction(async (tx) => {
    const existingAccount = await tx.iamAuthAccount.findUnique({
      where: {
        provider_providerAccountId: {
          provider: "supabase",
          providerAccountId: supabaseUser.id,
        },
      },
      include: { user: true },
    });

    if (existingAccount) {
      if (
        (emailVerifiedDate && !existingAccount.user.emailVerified) ||
        (normalizedEmail && existingAccount.user.email !== normalizedEmail)
      ) {
        return tx.iamUser.update({
          where: { id: existingAccount.user.id },
          data: {
            emailVerified: existingAccount.user.emailVerified ?? emailVerifiedDate,
            email: existingAccount.user.email ?? normalizedEmail,
          },
        });
      }
      return existingAccount.user;
    }

    let user = normalizedEmail
      ? await tx.iamUser.findUnique({ where: { email: normalizedEmail } })
      : null;

    if (!user) {
      user = await tx.iamUser.create({
        data: {
          userCode: `USR-${crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`,
          identityType: "HUMAN",
          username: buildSafeUsername(normalizedEmail ?? undefined, supabaseUser.id),
          email: normalizedEmail,
          emailVerified: emailVerifiedDate,
          fullName: resolvedName.slice(0, 200),
          preferredLocale: "en",
          accountStatus: "ACTIVE",
          canInteractiveLogin: true,
        },
      });
    } else if (emailVerifiedDate && !user.emailVerified) {
      user = await tx.iamUser.update({
        where: { id: user.id },
        data: { emailVerified: emailVerifiedDate },
      });
    }

    await tx.iamAuthAccount.upsert({
      where: {
        provider_providerAccountId: {
          provider: "supabase",
          providerAccountId: supabaseUser.id,
        },
      },
      update: {
        userId: user.id,
      },
      create: {
        userId: user.id,
        type: "oauth",
        provider: "supabase",
        providerAccountId: supabaseUser.id,
      },
    });

    return user;
  });
}

export async function recordLoginAuditEvent(params: {
  userId?: string | null;
  attemptedIdentifier: string;
  eventType: "LOGIN_SUCCESS" | "LOGIN_FAILED" | "LOGOUT" | "REGISTER";
  failureReason?: string;
}) {
  if (!isDatabaseConfigured()) return;
  try {
    const db = getDb();
    await db.iamLoginAuditEvent.create({
      data: {
        userId: params.userId ?? null,
        attemptedIdentifier: params.attemptedIdentifier.slice(0, 255),
        eventType: params.eventType,
        failureReason: params.failureReason ?? null,
      },
    });
  } catch {
    // Audit logging should not crash auth flow if DB is temporarily unreachable
  }
}

/**
 * Verifies the current user with Supabase Auth (`getUser()`) on the server
 * and loads their `iam_users` profile and active `iam_user_role_assignments`.
 */
export async function getVerifiedAppSession(): Promise<VerifiedAppUser | null> {
  if (!isSupabaseAuthConfigured()) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user: supabaseUser },
    error,
  } = await supabase.auth.getUser();

  if (error || !supabaseUser) {
    return null;
  }

  if (!isDatabaseConfigured()) {
    return {
      supabaseUserId: supabaseUser.id,
      iamUserId: null,
      userCode: null,
      email: supabaseUser.email ?? "",
      emailVerified: Boolean(supabaseUser.email_confirmed_at),
      fullName:
        (typeof supabaseUser.user_metadata?.full_name === "string"
          ? supabaseUser.user_metadata.full_name
          : supabaseUser.email?.split("@")[0]) ?? "SAMAGNA Member",
      fullNameLocal: null,
      phoneE164: null,
      preferredLocale: "en",
      accountStatus: "ACTIVE",
      dbRoleCode: null,
      uiRole: null,
      dbConnected: false,
    };
  }

  const iamUser = await ensureIamUserForSupabaseAuth(supabaseUser);
  if (!iamUser) {
    return null;
  }

  const db = getDb();
  const now = new Date();
  const activeAssignment = await db.iamUserRoleAssignment.findFirst({
    where: {
      userId: iamUser.id,
      isActive: true,
      revokedAt: null,
      validFrom: { lte: now },
      OR: [{ validTo: null }, { validTo: { gt: now } }],
    },
    include: {
      role: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const dbRoleCode = activeAssignment?.role.isActive
    ? activeAssignment.role.roleCode
    : null;

  return {
    supabaseUserId: supabaseUser.id,
    iamUserId: iamUser.id,
    userCode: iamUser.userCode,
    email: iamUser.email ?? supabaseUser.email ?? "",
    emailVerified: Boolean(iamUser.emailVerified || supabaseUser.email_confirmed_at),
    fullName: iamUser.fullName,
    fullNameLocal: iamUser.fullNameLocal,
    phoneE164: iamUser.phoneE164,
    preferredLocale: iamUser.preferredLocale === "or" ? "or" : "en",
    accountStatus: iamUser.accountStatus,
    dbRoleCode,
    uiRole: mapDbRoleToUiRole(dbRoleCode),
    dbConnected: true,
  };
}
