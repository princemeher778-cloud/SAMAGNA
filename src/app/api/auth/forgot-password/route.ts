import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseAuthConfigured } from "@/lib/supabase/config";
import { forgotPasswordSchema } from "@/lib/auth/validation";

export async function POST(request: NextRequest) {
  if (!isSupabaseAuthConfigured()) {
    return NextResponse.json(
      { error: "Authentication service is not configured." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid email address." },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  const origin = request.nextUrl.origin;

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/callback?type=recovery&next=/reset-password`,
  });

  if (error) {
    return NextResponse.json(
      { error: "Unable to send password reset email. Please try again later." },
      { status: 400 },
    );
  }

  return NextResponse.json({
    ok: true,
    message:
      "If an account exists for that email address, a password reset link has been sent.",
  });
}
