import {
  getOfflineDb,
  type OfflineOperationType,
  type SyncQueueItem,
} from "./db";

export async function computePayloadHash(
  payload: Record<string, unknown>,
): Promise<string> {
  const canonical = JSON.stringify(payload, Object.keys(payload).sort());
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const bytes = new TextEncoder().encode(canonical);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return canonical;
}

export async function enqueueOfflineOperation(params: {
  operationType: OfflineOperationType;
  payload: Record<string, unknown>;
  attachmentLocalId?: string | null;
  status?: "SAVED_LOCALLY" | "WAITING_TO_SYNC";
}): Promise<SyncQueueItem> {
  const db = getOfflineDb();
  if (!db) {
    throw new Error("Offline storage is only available in the browser.");
  }

  const now = Date.now();
  const idempotencyKey =
    typeof params.payload.idempotencyKey === "string" &&
    params.payload.idempotencyKey.length >= 8
      ? params.payload.idempotencyKey
      : `off-${crypto.randomUUID()}`;

  const normalizedPayload = {
    ...params.payload,
    idempotencyKey,
  };
  const payloadHash = await computePayloadHash(normalizedPayload);

  const item: SyncQueueItem = {
    idempotencyKey,
    operationType: params.operationType,
    payload: normalizedPayload,
    payloadHash,
    status: params.status ?? "WAITING_TO_SYNC",
    retryCount: 0,
    nextRetryAt: now,
    lastError: null,
    serverConflictData: null,
    attachmentLocalId: params.attachmentLocalId ?? null,
    createdAt: now,
    updatedAt: now,
  };

  const id = await db.syncQueue.add(item);
  return { ...item, id };
}

export interface SyncBatchServerResult {
  idempotencyKey: string;
  status: "SYNCED" | "CONFLICT" | "FAILED";
  message?: string;
  serverData?: Record<string, unknown>;
}

export async function runOfflineSync(): Promise<{
  synced: number;
  conflicts: number;
  failed: number;
}> {
  const db = getOfflineDb();
  if (!db) return { synced: 0, conflicts: 0, failed: 0 };
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { synced: 0, conflicts: 0, failed: 0 };
  }

  const now = Date.now();
  const candidates = await db.syncQueue
    .where("status")
    .anyOf(["WAITING_TO_SYNC", "SYNC_FAILED"])
    .toArray();

  const due = candidates
    .filter((item) => item.nextRetryAt <= now)
    .sort((a, b) => a.createdAt - b.createdAt)
    .slice(0, 25);

  if (due.length === 0) {
    return { synced: 0, conflicts: 0, failed: 0 };
  }

  // Upload any pending local attachments first
  const readyForServer: SyncQueueItem[] = [];
  for (const item of due) {
    if (item.id) {
      await db.syncQueue.update(item.id, { status: "SYNCING", updatedAt: Date.now() });
    }

    if (item.attachmentLocalId && !item.payload.photoStoragePath) {
      const att = await db.localAttachments
        .where("localId")
        .equals(item.attachmentLocalId)
        .first();

      if (att) {
        if (att.uploadedStoragePath) {
          item.payload = {
            ...item.payload,
            photoStoragePath: att.uploadedStoragePath,
          };
        } else {
          try {
            const form = new FormData();
            form.append("file", att.blob, att.fileName);
            form.append("contextType", "PICKUP_REQUEST");
            const upRes = await fetch("/api/uploads/evidence", {
              method: "POST",
              body: form,
            });
            const upJson = await upRes.json();
            if (!upRes.ok) {
              throw new Error(upJson.error ?? "Photo upload failed.");
            }
            if (att.id) {
              await db.localAttachments.update(att.id, {
                uploadedStoragePath: upJson.storagePath,
              });
            }
            item.payload = {
              ...item.payload,
              photoStoragePath: upJson.storagePath,
            };
          } catch (err) {
            const nextRetryCount = item.retryCount + 1;
            const backoffMs = Math.min(300_000, Math.pow(2, nextRetryCount) * 2000);
            if (item.id) {
              await db.syncQueue.update(item.id, {
                status: "SYNC_FAILED",
                retryCount: nextRetryCount,
                nextRetryAt: Date.now() + backoffMs,
                lastError:
                  err instanceof Error ? err.message : "Attachment upload failed.",
                updatedAt: Date.now(),
              });
            }
            continue;
          }
        }
      }
    }
    readyForServer.push(item);
  }

  if (readyForServer.length === 0) {
    return { synced: 0, conflicts: 0, failed: due.length };
  }

  let synced = 0;
  let conflicts = 0;
  let failed = 0;

  try {
    const res = await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        operations: readyForServer.map((op) => ({
          idempotencyKey: op.idempotencyKey,
          operationType: op.operationType,
          payload: op.payload,
          payloadHash: op.payloadHash,
        })),
      }),
    });

    const data = (await res.json()) as {
      results?: SyncBatchServerResult[];
      error?: string;
    };

    if (!res.ok || !Array.isArray(data.results)) {
      throw new Error(data.error ?? "Server sync failed.");
    }

    const byKey = new Map(data.results.map((r) => [r.idempotencyKey, r]));

    for (const item of readyForServer) {
      const result = byKey.get(item.idempotencyKey);
      if (!item.id) continue;

      if (!result || result.status === "FAILED") {
        const nextRetryCount = item.retryCount + 1;
        const backoffMs = Math.min(300_000, Math.pow(2, nextRetryCount) * 2000);
        await db.syncQueue.update(item.id, {
          status: "SYNC_FAILED",
          retryCount: nextRetryCount,
          nextRetryAt: Date.now() + backoffMs,
          lastError: result?.message ?? "Sync failed on server.",
          updatedAt: Date.now(),
        });
        failed += 1;
      } else if (result.status === "CONFLICT") {
        await db.syncQueue.update(item.id, {
          status: "CONFLICT",
          lastError: result.message ?? "Server state conflict detected.",
          serverConflictData: result.serverData ?? null,
          updatedAt: Date.now(),
        });
        conflicts += 1;
      } else {
        await db.syncQueue.update(item.id, {
          status: "SYNCED",
          lastError: null,
          serverConflictData: null,
          updatedAt: Date.now(),
        });
        synced += 1;
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error during sync.";
    for (const item of readyForServer) {
      if (!item.id) continue;
      const nextRetryCount = item.retryCount + 1;
      const backoffMs = Math.min(300_000, Math.pow(2, nextRetryCount) * 2000);
      await db.syncQueue.update(item.id, {
        status: "SYNC_FAILED",
        retryCount: nextRetryCount,
        nextRetryAt: Date.now() + backoffMs,
        lastError: msg,
        updatedAt: Date.now(),
      });
      failed += 1;
    }
  }

  return { synced, conflicts, failed };
}
