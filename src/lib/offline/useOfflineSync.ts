"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getOfflineDb,
  type OfflineOperationType,
  type SyncQueueItem,
} from "./db";
import { enqueueOfflineOperation, runOfflineSync } from "./sync-engine";

export function useOfflineSync(onSynced?: () => void) {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [queueItems, setQueueItems] = useState<SyncQueueItem[]>([]);
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(null);

  const refreshQueue = useCallback(async () => {
    const db = getOfflineDb();
    if (!db) return;
    const all = await db.syncQueue.orderBy("createdAt").reverse().toArray();
    setQueueItems(all);
  }, []);

  const syncNow = useCallback(async () => {
    setIsSyncing(true);
    try {
      const result = await runOfflineSync();
      await refreshQueue();
      if (result.synced > 0) {
        setLastSyncAt(Date.now());
        onSynced?.();
      }
      return result;
    } finally {
      setIsSyncing(false);
    }
  }, [onSynced, refreshQueue]);

  useEffect(() => {
    const runInit = async () => {
      await refreshQueue();
    };
    void runInit();

    const handleOnline = () => {
      setIsOnline(true);
      void syncNow();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [refreshQueue, syncNow]);

  const enqueue = useCallback(
    async (params: {
      operationType: OfflineOperationType;
      payload: Record<string, unknown>;
      attachmentLocalId?: string | null;
    }) => {
      const created = await enqueueOfflineOperation(params);
      await refreshQueue();
      return created;
    },
    [refreshQueue],
  );

  const retryItem = useCallback(
    async (id: number) => {
      const db = getOfflineDb();
      if (!db) return;
      await db.syncQueue.update(id, {
        status: "WAITING_TO_SYNC",
        nextRetryAt: Date.now(),
        updatedAt: Date.now(),
      });
      await refreshQueue();
      if (navigator.onLine) {
        await syncNow();
      }
    },
    [refreshQueue, syncNow],
  );

  const keepServerVersion = useCallback(
    async (id: number) => {
      const db = getOfflineDb();
      if (!db) return;
      await db.syncQueue.delete(id);
      await refreshQueue();
      onSynced?.();
    },
    [onSynced, refreshQueue],
  );

  const saveLocalAttachment = useCallback(async (file: File): Promise<string> => {
    const db = getOfflineDb();
    if (!db) throw new Error("Offline storage unavailable.");
    const localId = `att-${crypto.randomUUID()}`;
    await db.localAttachments.add({
      localId,
      fileName: file.name,
      mimeType: file.type,
      blob: file,
      uploadedStoragePath: null,
      createdAt: Date.now(),
    });
    return localId;
  }, []);

  const pendingCount = queueItems.filter(
    (i) =>
      i.status === "WAITING_TO_SYNC" ||
      i.status === "SAVED_LOCALLY" ||
      i.status === "SYNCING",
  ).length;
  const conflictCount = queueItems.filter((i) => i.status === "CONFLICT").length;
  const failedCount = queueItems.filter((i) => i.status === "SYNC_FAILED").length;

  return {
    isOnline,
    isSyncing,
    queueItems,
    pendingCount,
    conflictCount,
    failedCount,
    lastSyncAt,
    enqueue,
    syncNow,
    retryItem,
    keepServerVersion,
    saveLocalAttachment,
    refreshQueue,
  };
}
