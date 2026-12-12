import Dexie, { type Table } from "dexie";

export type OfflineOperationType =
  | "PICKUP_CREATE"
  | "PICKUP_CANCEL"
  | "PICKUP_TRANSITION"
  | "WEIGHMENT_RECORD";

export type SyncQueueStatus =
  | "SAVED_LOCALLY"
  | "WAITING_TO_SYNC"
  | "SYNCING"
  | "SYNCED"
  | "SYNC_FAILED"
  | "CONFLICT";

export interface SyncQueueItem {
  id?: number;
  idempotencyKey: string;
  operationType: OfflineOperationType;
  payload: Record<string, unknown>;
  payloadHash: string;
  status: SyncQueueStatus;
  retryCount: number;
  nextRetryAt: number;
  lastError?: string | null;
  serverConflictData?: Record<string, unknown> | null;
  attachmentLocalId?: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface CachedCatalogueEntry {
  key: string;
  data: unknown;
  cachedAt: number;
}

export interface LocalAttachmentItem {
  id?: number;
  localId: string;
  fileName: string;
  mimeType: string;
  blob: Blob;
  uploadedStoragePath?: string | null;
  createdAt: number;
}

export class SamagnaOfflineDB extends Dexie {
  syncQueue!: Table<SyncQueueItem, number>;
  cachedCatalogue!: Table<CachedCatalogueEntry, string>;
  localAttachments!: Table<LocalAttachmentItem, number>;

  constructor() {
    super("SamagnaOfflineDB");
    this.version(1).stores({
      syncQueue:
        "++id, &idempotencyKey, operationType, status, nextRetryAt, createdAt",
      cachedCatalogue: "&key, cachedAt",
      localAttachments: "++id, &localId, createdAt",
    });
  }
}

let offlineDbInstance: SamagnaOfflineDB | null = null;

export function getOfflineDb(): SamagnaOfflineDB | null {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return null;
  }
  if (!offlineDbInstance) {
    offlineDbInstance = new SamagnaOfflineDB();
  }
  return offlineDbInstance;
}
