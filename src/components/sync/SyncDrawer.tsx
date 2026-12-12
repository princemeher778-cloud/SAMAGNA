"use client";

import { RefreshCw, X } from "lucide-react";
import type { SyncQueueItem } from "@/lib/offline/db";

interface SyncDrawerProps {
  open: boolean;
  items: SyncQueueItem[];
  onClose: () => void;
  onRetry: (id: number) => void;
}

export function SyncDrawer({ open, items, onClose, onRetry }: SyncDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#102D20]/45"
      role="dialog"
      aria-modal="true"
      aria-label="Offline Sync Queue"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-[#F6F3EA] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E7E0D2] pb-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#102D20]">
              Offline Sync Queue
            </h2>
            <p className="text-xs text-[#204B36]">
              Records saved locally until acknowledged by the server.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sync queue"
            className="rounded-lg border border-[#E7E0D2] bg-white p-2 text-[#102D20]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-3 overflow-y-auto">
          {items.length === 0 ? (
            <p className="rounded-xl border border-[#E7E0D2] bg-white p-4 text-xs text-earth-700">
              No offline operations queued.
            </p>
          ) : (
            items.map((item) => (
              <div
                key={item.idempotencyKey}
                className="rounded-xl border border-[#E7E0D2] bg-white p-4 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-[#102D20]">
                    {item.operationType}
                  </span>
                  <span className="rounded-full bg-[#E7E0D2] px-2.5 py-0.5 font-semibold text-[#102D20]">
                    {item.status}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-earth-600">
                  {new Date(item.createdAt).toLocaleString()}
                </p>
                {item.lastError && (
                  <p className="mt-1.5 rounded-lg bg-red-50 p-2 text-red-800">
                    {item.lastError}
                  </p>
                )}
                {item.status === "SYNC_FAILED" && item.id && (
                  <button
                    type="button"
                    onClick={() => onRetry(item.id!)}
                    className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[#102D20] px-3 py-1.5 font-semibold text-[#F6F3EA] hover:bg-[#204B36]"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Retry Now
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
