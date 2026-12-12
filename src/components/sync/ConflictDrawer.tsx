"use client";

import { AlertTriangle, X } from "lucide-react";
import type { SyncQueueItem } from "@/lib/offline/db";

interface ConflictDrawerProps {
  open: boolean;
  conflicts: SyncQueueItem[];
  onClose: () => void;
  onKeepServer: (id: number) => void;
  onRetry: (id: number) => void;
}

export function ConflictDrawer({
  open,
  conflicts,
  onClose,
  onKeepServer,
  onRetry,
}: ConflictDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#102D20]/45"
      role="dialog"
      aria-modal="true"
      aria-label="Sync Conflicts"
    >
      <div className="flex h-full w-full max-w-lg flex-col bg-[#F6F3EA] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E7E0D2] pb-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-[#B57C4B]" />
            <div>
              <h2 className="font-display text-xl font-semibold text-[#102D20]">
                Resolve Sync Conflicts
              </h2>
              <p className="text-xs text-[#204B36]">
                Server records changed while you were offline. Review before acting.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close conflict drawer"
            className="rounded-lg border border-[#E7E0D2] bg-white p-2 text-[#102D20]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-4 overflow-y-auto">
          {conflicts.length === 0 ? (
            <p className="rounded-xl border border-[#E7E0D2] bg-white p-4 text-xs text-earth-700">
              No unresolved conflicts.
            </p>
          ) : (
            conflicts.map((item) => (
              <div
                key={item.idempotencyKey}
                className="space-y-3 rounded-xl border border-[#E7E0D2] bg-white p-4 text-xs"
              >
                <div className="font-mono font-semibold text-[#102D20]">
                  {item.operationType} &bull; {item.lastError}
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-[#E7E0D2] bg-[#F6F3EA] p-2.5">
                    <p className="font-semibold text-[#102D20]">Local Draft</p>
                    <pre className="mt-1 overflow-x-auto text-[11px] text-earth-700">
                      {JSON.stringify(item.payload, null, 2)}
                    </pre>
                  </div>
                  <div className="rounded-lg border border-[#71947B]/40 bg-[#71947B]/10 p-2.5">
                    <p className="font-semibold text-[#102D20]">Authoritative Server</p>
                    <pre className="mt-1 overflow-x-auto text-[11px] text-earth-700">
                      {JSON.stringify(item.serverConflictData ?? {}, null, 2)}
                    </pre>
                  </div>
                </div>

                {item.id && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onKeepServer(item.id!)}
                      className="rounded-lg bg-[#102D20] px-3 py-2 font-semibold text-[#F6F3EA] hover:bg-[#204B36]"
                    >
                      Keep Server Version
                    </button>
                    <button
                      type="button"
                      onClick={() => onRetry(item.id!)}
                      className="rounded-lg border border-[#E7E0D2] bg-[#F6F3EA] px-3 py-2 font-semibold text-[#102D20] hover:bg-[#E7E0D2]"
                    >
                      Retry Submission
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
