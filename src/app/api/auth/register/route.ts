import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseAuthConfigured } from "@/lib/supabase/config";
import { registerSchema } from "@/lib/auth/validation";
import {
  ensureIamUserForSupabaseAuth,
  recordLoginAuditEvent,
} from "@/lib/auth/profile-sync";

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

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid registration details.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const { fullName, email, password } = parsed.data;
  const supabase = await createSupabaseServerClient();
  const origin = request.nextUrl.origin;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
      emailRedirectTo: `${origin}/auth/callback?next=/dashboard/profile`,
    },
  });

  if (error) {
    const isDuplicate =
      error.message.toLowerCase().includes("already registered") ||
      error.message.toLowerCase().includes("already exists");
    return NextResponse.json(
      {
        error: isDuplicate
          ? "An account with this email already exists. Please sign in instead."
          : error.message,
      },
      { status: isDuplicate ? 409 : 400 },
    );
  }

  // Supabase returns a user with empty identities if email already exists and enumeration protection is on
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return NextResponse.json(
      {
        error: "An account with this email already exists. Please sign in instead.",
      },
      { status: 409 },
    );
  }

  let iamUserId: string | null = null;
  if (data.user) {
    try {
      const iamUser = await ensureIamUserForSupabaseAuth(data.user, fullName);
      iamUserId = iamUser?.id ?? null;
    } catch {
      // If DB is not yet migrated/configured, Supabase Auth user is still created and will sync on first verified login
    }
    await recordLoginAuditEvent({
      userId: iamUserId,
      attemptedIdentifier: email,
      eventType: "REGISTER",
    });
  }

  const requiresEmailConfirmation = !data.session;

  return NextResponse.json(
    {
      ok: true,
      requiresEmailConfirmation,
      message: requiresEmailConfirmation
        ? "Account created. Please check your email and click the verification link before signing in."
        : "Account created and verified.",
    },
    { status: 201 },
  );
}
