import { createHash } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";
import { getDb } from "@/lib/db";

const SENSITIVE_KEY_PATTERN =
  /(password|token|secret|service_role|serviceRoleKey|private_key|authorization|cookie)/i;

export function sanitizeAuditState(
  input: Record<string, unknown> | null | undefined,
): Prisma.InputJsonValue | undefined {
  if (!input) return undefined;
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      cleaned[key] = "[REDACTED]";
      continue;
    }
    if (value && typeof value === "object" && !Array.isArray(value)) {
      cleaned[key] = sanitizeAuditState(value as Record<string, unknown>);
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned as Prisma.InputJsonValue;
}

export interface RecordAuditLogParams {
  actorUserId: string;
  actorRoleCode: string;
  portalCode: "COMMUNITY" | "OPERATIONS" | "MARKETPLACE" | "AI_AUDIT_ADMIN" | "IAM";
  actionType: string;
  entityType: string;
  entityId?: string | null;
  previousState?: Record<string, unknown> | null;
  newState?: Record<string, unknown> | null;
}

type DbOrTx = PrismaClient | Prisma.TransactionClient;

/**
 * Appends a hash-chained event to `audit_logs` (protected by `trg_audit_logs_append_only`).
 * Automatically redacts any secret/credential keys from state snapshots.
 */
export async function recordAuditLog(
  params: RecordAuditLogParams,
  tx?: DbOrTx,
) {
  const client: DbOrTx = tx ?? getDb();

  const latest = await client.auditLog.findFirst({
    orderBy: { occurredAt: "desc" },
    select: { eventHash: true },
  });

  const previousHash = latest?.eventHash ?? null;
  const previousStateJson = sanitizeAuditState(params.previousState);
  const newStateJson = sanitizeAuditState(params.newState);
  const occurredAt = new Date();

  const hashPayload = JSON.stringify({
    previousHash,
    actorUserId: params.actorUserId,
    actorRoleCode: params.actorRoleCode,
    portalCode: params.portalCode,
    actionType: params.actionType,
    entityType: params.entityType,
    entityId: params.entityId ?? null,
    previousStateJson: previousStateJson ?? null,
    newStateJson: newStateJson ?? null,
    occurredAt: occurredAt.toISOString(),
  });

  const eventHash = createHash("sha256").update(hashPayload).digest("hex");

  return client.auditLog.create({
    data: {
      actorUserId: params.actorUserId,
      actorRoleCode: params.actorRoleCode,
      portalCode: params.portalCode,
      actionType: params.actionType,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      ...(previousStateJson !== undefined ? { previousStateJson } : {}),
      ...(newStateJson !== undefined ? { newStateJson } : {}),
      previousHash,
      eventHash,
      occurredAt,
    },
  });
}
