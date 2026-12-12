import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseAuthConfigured } from "@/lib/supabase/config";
import { loginSchema } from "@/lib/auth/validation";
import {
  ensureIamUserForSupabaseAuth,
  getVerifiedAppSession,
  recordLoginAuditEvent,
} from "@/lib/auth/profile-sync";
import { getDashboardPathForRole } from "@/data/roles";
import { sanitizeRedirectPath } from "@/lib/auth/redirects";

export async function POST(request: NextRequest) {
  if (!isSupabaseAuthConfigured()) {
    return NextResponse.json(
      {
        error:
          "Authentication service is not configured. Please contact the administrator.",
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid login credentials.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const { email, password } = parsed.data;
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    await recordLoginAuditEvent({
      attemptedIdentifier: email,
      eventType: "LOGIN_FAILED",
      failureReason: error?.message ?? "Invalid credentials",
    });
    const isUnconfirmed = error?.message.toLowerCase().includes("email not confirmed");
    return NextResponse.json(
      {
        error: isUnconfirmed
          ? "Please verify your email address before signing in."
          : "Invalid email or password.",
      },
      { status: 401 },
    );
  }

  let iamUserId: string | null = null;
  try {
    const iamUser = await ensureIamUserForSupabaseAuth(data.user);
    iamUserId = iamUser?.id ?? null;
  } catch {
    // DB sync fallback handled in getVerifiedAppSession
  }

  await recordLoginAuditEvent({
    userId: iamUserId,
    attemptedIdentifier: email,
    eventType: "LOGIN_SUCCESS",
  });

  const appSession = await getVerifiedAppSession();
  if (appSession && appSession.accountStatus !== "ACTIVE") {
    await supabase.auth.signOut();
    return NextResponse.json(
      { error: "This account is suspended or deactivated. Contact an administrator." },
      { status: 403 },
    );
  }

  const requestedNext = request.nextUrl.searchParams.get("next");
  const defaultDestination = appSession?.uiRole
    ? getDashboardPathForRole(appSession.uiRole)
    : "/dashboard/profile";

  const redirectTo = sanitizeRedirectPath(requestedNext, defaultDestination);

  return NextResponse.json({
    ok: true,
    redirectTo,
    user: appSession
      ? {
          email: appSession.email,
          fullName: appSession.fullName,
          role: appSession.uiRole,
          dbRoleCode: appSession.dbRoleCode,
        }
      : null,
  });
}
