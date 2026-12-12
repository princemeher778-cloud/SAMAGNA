import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseAuthConfigured } from "@/lib/supabase/config";
import { sanitizeRedirectPath } from "@/lib/auth/redirects";
import { ensureIamUserForSupabaseAuth } from "@/lib/auth/profile-sync";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const type = searchParams.get("type");
  const nextParam = searchParams.get("next");

  if (!isSupabaseAuthConfigured()) {
    return NextResponse.redirect(`${origin}/login?error=auth_not_configured`);
  }

  if (!code) {
    const errorPath =
      type === "recovery"
        ? "/reset-password?error=invalid_or_expired_link"
        : "/login?error=missing_auth_code";
    return NextResponse.redirect(`${origin}${errorPath}`);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    const errorPath =
      type === "recovery"
        ? "/reset-password?error=invalid_or_expired_link"
        : "/login?error=verification_failed";
    return NextResponse.redirect(`${origin}${errorPath}`);
  }

  try {
    await ensureIamUserForSupabaseAuth(data.user);
  } catch {
    // Profile sync will retry on next verified request if DB is temporarily unavailable
  }

  const defaultDestination =
    type === "recovery" ? "/reset-password" : "/dashboard/profile";
  const safeNext = sanitizeRedirectPath(nextParam, defaultDestination);

  return NextResponse.redirect(`${origin}${safeNext}`);
}
