import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseAuthConfigured } from "@/lib/supabase/config";
import { recordLoginAuditEvent } from "@/lib/auth/profile-sync";

export async function POST() {
  if (!isSupabaseAuthConfigured()) {
    return NextResponse.json({ ok: true, redirectTo: "/login" });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.auth.signOut();
  if (error) {
    return NextResponse.json(
      { error: "Unable to sign out cleanly. Please try again." },
      { status: 500 },
    );
  }

  if (user?.email) {
    await recordLoginAuditEvent({
      attemptedIdentifier: user.email,
      eventType: "LOGOUT",
    });
  }

  return NextResponse.json({ ok: true, redirectTo: "/login" });
}
