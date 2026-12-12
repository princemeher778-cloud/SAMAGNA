import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { getVerifiedAppSession } from "@/lib/auth/profile-sync";
import { profileUpdateSchema } from "@/lib/auth/validation";

export async function GET() {
  const session = await getVerifiedAppSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  return NextResponse.json({ user: session });
}

export async function PATCH(request: NextRequest) {
  const session = await getVerifiedAppSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  if (!session.dbConnected || !session.iamUserId) {
    return NextResponse.json(
      { error: "Database profile storage is not configured." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid profile update.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const db = getDb();
  const updated = await db.iamUser.update({
    where: { id: session.iamUserId },
    data: {
      ...(parsed.data.fullName !== undefined ? { fullName: parsed.data.fullName } : {}),
      ...(parsed.data.fullNameLocal !== undefined
        ? { fullNameLocal: parsed.data.fullNameLocal }
        : {}),
      ...(parsed.data.phoneE164 !== undefined ? { phoneE164: parsed.data.phoneE164 } : {}),
      ...(parsed.data.preferredLocale !== undefined
        ? { preferredLocale: parsed.data.preferredLocale }
        : {}),
    },
  });

  return NextResponse.json({
    ok: true,
    user: {
      ...session,
      fullName: updated.fullName,
      fullNameLocal: updated.fullNameLocal,
      phoneE164: updated.phoneE164,
      preferredLocale: updated.preferredLocale === "or" ? "or" : "en",
    },
  });
}
