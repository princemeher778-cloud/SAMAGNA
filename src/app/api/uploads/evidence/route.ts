import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { recordAuditLog } from "@/lib/audit/audit-log";
import { AuthError, requireAuthenticatedUser } from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleAuthError } from "@/lib/auth/require-permission";
import {
  canAccessCollectionCentre,
  canAccessCommunity,
  hasStateWideScope,
} from "@/lib/auth/scope";

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const EVIDENCE_BUCKET = "samagna-evidence";

function isStorageConfigured(): boolean {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return Boolean(url && key && !key.includes("<"));
}

export async function POST(request: NextRequest) {
  try {
    const actor = await requireAuthenticatedUser();
    if (
      !actor.permissions.has(PERMISSIONS.COMMUNITY_COLLECTION_SUBMIT) &&
      !actor.permissions.has(PERMISSIONS.PRODUCE_WEIGHMENT_RECORD)
    ) {
      throw new AuthError(
        403,
        "FORBIDDEN",
        "You do not have permission to upload evidence photos.",
      );
    }

    if (!isStorageConfigured()) {
      return NextResponse.json(
        {
          error:
            "Supabase Storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env to enable photo uploads.",
        },
        { status: 503 },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const contextType = formData.get("contextType");
    const entityId = formData.get("entityId");

    if (
      contextType !== "PICKUP_REQUEST" &&
      contextType !== "WEIGHMENT_EVIDENCE"
    ) {
      return NextResponse.json(
        { error: "Invalid contextType. Must be PICKUP_REQUEST or WEIGHMENT_EVIDENCE." },
        { status: 400 },
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Image file is required." }, { status: 400 });
    }

    const ext = ALLOWED_MIME_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Unsupported file type. Allowed: JPEG, PNG, WebP." },
        { status: 400 },
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "File size must be between 1 byte and 5 MB." },
        { status: 400 },
      );
    }

    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, "0");
    const storagePath = `${contextType}/${year}/${month}/${randomUUID()}.${ext}`;

    const supabaseAdmin = getSupabaseAdminClient();
    const arrayBuffer = await file.arrayBuffer();
    const { error: uploadError } = await supabaseAdmin.storage
      .from(EVIDENCE_BUCKET)
      .upload(storagePath, arrayBuffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Storage upload failed: ${uploadError.message}` },
        { status: 502 },
      );
    }

    await recordAuditLog({
      actorUserId: actor.iamUserId,
      actorRoleCode: actor.roleCode ?? "COLLECTOR",
      portalCode: contextType === "PICKUP_REQUEST" ? "COMMUNITY" : "OPERATIONS",
      actionType: "EVIDENCE_PHOTO_UPLOADED",
      entityType:
        contextType === "PICKUP_REQUEST"
          ? "produce_pickup_requests"
          : "produce_weighment_evidence",
      entityId: typeof entityId === "string" ? entityId : null,
      newState: {
        storagePath,
        mimeType: file.type,
        sizeBytes: file.size,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        storagePath,
        mimeType: file.type,
        sizeBytes: file.size,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function GET(request: NextRequest) {
  try {
    const actor = await requireAuthenticatedUser();
    const path = request.nextUrl.searchParams.get("path")?.trim();

    if (!path || path.includes("..")) {
      return NextResponse.json({ error: "Valid storage path is required." }, { status: 400 });
    }

    const db = getDb();
    const isGlobal =
      hasStateWideScope(actor) || actor.roleCode === "SUPER_ADMIN";

    const pickup = await db.producePickupRequest.findFirst({
      where: { photoStoragePath: path },
      select: { collectorId: true, communityId: true, centreId: true },
    });

    if (pickup) {
      const isOwner = actor.collectorId === pickup.collectorId;
      const inComm =
        actor.roleCode !== "COLLECTOR" &&
        (await canAccessCommunity(actor, pickup.communityId));
      const inCentre = await canAccessCollectionCentre(actor, pickup.centreId);
      if (!isGlobal && !isOwner && !inComm && !inCentre) {
        throw new AuthError(403, "SCOPE_DENIED", "Access denied to this evidence file.");
      }
    } else {
      const evidence = await db.produceWeighmentEvidence.findFirst({
        where: { storageObjectPath: path },
        select: { weighment: { select: { centreId: true } } },
      });
      if (!evidence) {
        return NextResponse.json({ error: "Evidence file not found." }, { status: 404 });
      }
      const inCentre = await canAccessCollectionCentre(
        actor,
        evidence.weighment.centreId,
      );
      if (!isGlobal && !inCentre) {
        throw new AuthError(403, "SCOPE_DENIED", "Access denied to this evidence file.");
      }
    }

    if (!isStorageConfigured()) {
      return NextResponse.json(
        { error: "Supabase Storage is not configured." },
        { status: 503 },
      );
    }

    const supabaseAdmin = getSupabaseAdminClient();
    const { data, error } = await supabaseAdmin.storage
      .from(EVIDENCE_BUCKET)
      .createSignedUrl(path, 300);

    if (error || !data?.signedUrl) {
      return NextResponse.json(
        { error: "Could not generate signed URL." },
        { status: 502 },
      );
    }

    return NextResponse.json({ signedUrl: data.signedUrl, expiresInSeconds: 300 });
  } catch (error) {
    return handleAuthError(error);
  }
}
