"use client";

import {
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  Loader2,
  RefreshCw,
  Wifi,
} from "lucide-react";

interface SyncStatusBannerProps {
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
  conflictCount: number;
  failedCount: number;
  onSyncNow: () => void;
  onOpenSyncDrawer: () => void;
  onOpenConflictDrawer: () => void;
}

export function SyncStatusBanner({
  isOnline,
  isSyncing,
  pendingCount,
  conflictCount,
  failedCount,
  onSyncNow,
  onOpenSyncDrawer,
  onOpenConflictDrawer,
}: SyncStatusBannerProps) {
  const issueCount = conflictCount + failedCount;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warm-border bg-[#F6F3EA] px-4 py-3 text-xs text-[#102D20]">
      <div className="flex flex-wrap items-center gap-2.5">
        {!isOnline ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B57C4B]/15 px-3 py-1 font-semibold text-[#102D20]">
            <CloudOff className="h-3.5 w-3.5 text-[#B57C4B]" />
            Offline — Saving locally
          </span>
        ) : isSyncing ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#204B36]/10 px-3 py-1 font-semibold text-[#204B36]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Syncing...
          </span>
        ) : issueCount > 0 ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 font-semibold text-red-900">
            <AlertTriangle className="h-3.5 w-3.5" />
            Sync issues ({issueCount})
          </span>
        ) : pendingCount > 0 ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E7E0D2] px-3 py-1 font-semibold text-[#102D20]">
            <Wifi className="h-3.5 w-3.5 text-[#204B36]" />
            Waiting to sync ({pendingCount})
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#71947B]/20 px-3 py-1 font-semibold text-[#102D20]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#204B36]" />
            All synced
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {conflictCount > 0 && (
          <button
            type="button"
            onClick={onOpenConflictDrawer}
            className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 font-semibold text-red-900 hover:bg-red-100"
          >
            Resolve Conflicts ({conflictCount})
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSyncDrawer}
          className="rounded-lg border border-warm-border bg-white px-3 py-1.5 font-semibold text-[#102D20] hover:bg-[#E7E0D2]/50"
        >
          Sync Queue ({pendingCount + issueCount})
        </button>

        <button
          type="button"
          disabled={!isOnline || isSyncing}
          onClick={onSyncNow}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#102D20] px-3 py-1.5 font-semibold text-[#F6F3EA] hover:bg-[#204B36] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`} />
          Sync Now
        </button>
      </div>
    </div>
  );
}
