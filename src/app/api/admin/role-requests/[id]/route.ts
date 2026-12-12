import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { requireAuthenticatedUser } from "@/lib/auth/authorization";
import { requireResourceAccess } from "@/lib/auth/policies/resource-policy";
import { handleAuthError } from "@/lib/auth/require-permission";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requireAuthenticatedUser();
    const { id } = await context.params;
    await requireResourceAccess(actor, "role_request", id, "read");

    const db = getDb();
    const record = await db.iamRoleRequest.findUnique({
      where: { id },
      include: {
        applicant: {
          select: { id: true, userCode: true, fullName: true, email: true, accountStatus: true },
        },
        requestedRole: {
          select: { id: true, roleCode: true, displayName: true, registrationMode: true },
        },
        reviewer: {
          select: { id: true, fullName: true, userCode: true },
        },
      },
    });

    if (!record) {
      return NextResponse.json({ error: "Role request not found." }, { status: 404 });
    }

    return NextResponse.json({ request: record });
  } catch (error) {
    return handleAuthError(error);
  }
}
