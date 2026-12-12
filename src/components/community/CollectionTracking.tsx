"use client";

import { useState } from "react";
import { Check, CircleDot, Clock } from "lucide-react";
import { DEMO_TRACKING_BATCHES, TRACKING_STAGES } from "@/data/community";

export function CollectionTracking() {
  const [selectedBatchId, setSelectedBatchId] = useState(
    DEMO_TRACKING_BATCHES[0].batchId,
  );

  const activeBatch =
    DEMO_TRACKING_BATCHES.find((b) => b.batchId === selectedBatchId) ??
    DEMO_TRACKING_BATCHES[0];

  return (
    <section
      aria-labelledby="collection-tracking-heading"
      className="rounded-2xl border border-sage-border/70 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-4 border-b border-warm-border pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="collection-tracking-heading"
              className="font-display text-xl font-semibold text-forest-950"
            >
              Collection Tracking
            </h2>
            <span className="rounded-full bg-cream-50 px-2.5 py-0.5 text-[11px] font-semibold text-leaf-700 ring-1 ring-warm-border">
              Demo Workflow
            </span>
          </div>
          <p className="mt-1 text-sm text-earth-600">
            Track produce progression from village submission through verified
            settlement.
          </p>
        </div>

        {/* Sample Batch Switcher */}
        <div className="flex flex-wrap gap-2">
          {DEMO_TRACKING_BATCHES.map((batch) => {
            const isSelected = batch.batchId === activeBatch.batchId;
            return (
              <button
                key={batch.batchId}
                type="button"
                onClick={() => setSelectedBatchId(batch.batchId)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isSelected
                    ? "bg-forest-900 text-cream-50 shadow-xs"
                    : "border border-warm-border bg-cream-50 text-forest-900 hover:bg-leaf-100"
                }`}
              >
                {batch.batchId} &bull; {batch.produce}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Batch Metadata Strip */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-cream-50 px-4 py-3 text-xs text-earth-700">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span>
            <strong className="text-forest-950">Batch:</strong>{" "}
            <span className="font-mono">{activeBatch.batchId}</span>
          </span>
          <span>
            <strong className="text-forest-950">SHG:</strong>{" "}
            {activeBatch.shgName}
          </span>
          <span>
            <strong className="text-forest-950">Quantity:</strong>{" "}
            {activeBatch.quantity}
          </span>
        </div>
        <span className="font-medium text-leaf-700">
          {activeBatch.updatedLabel}
        </span>
      </div>

      {/* Horizontal 6-Step Progress Tracker */}
      <div className="mt-6 overflow-x-auto pb-2">
        <ol className="grid min-w-[680px] grid-cols-6 gap-3">
          {TRACKING_STAGES.map((stage, index) => {
            const isCompleted = index < activeBatch.currentStageIndex;
            const isCurrent = index === activeBatch.currentStageIndex;

            return (
              <li key={stage} className="relative flex flex-col items-center text-center">
                {/* Connecting Track Line */}
                {index < TRACKING_STAGES.length - 1 && (
                  <div
                    aria-hidden="true"
                    className={`absolute left-1/2 top-4.5 h-0.5 w-full ${
                      isCompleted ? "bg-leaf-600" : "bg-warm-border"
                    }`}
                  />
                )}

                <span
                  className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 transition-colors ${
                    isCompleted
                      ? "border-leaf-600 bg-leaf-600 text-white"
                      : isCurrent
                        ? "border-forest-900 bg-leaf-100 text-forest-900 ring-4 ring-leaf-100"
                        : "border-warm-border bg-white text-earth-600"
                  }`}
                >
                  {isCompleted ? (
                    <Check className="h-4 w-4" />
                  ) : isCurrent ? (
                    <CircleDot className="h-4 w-4" />
                  ) : (
                    <Clock className="h-3.5 w-3.5" />
                  )}
                </span>

                <span
                  className={`mt-2.5 text-xs font-semibold leading-snug ${
                    isCompleted || isCurrent
                      ? "text-forest-950"
                      : "text-earth-600"
                  }`}
                >
                  {stage}
                </span>

                <span className="mt-0.5 text-[10px] font-medium text-earth-600">
                  {isCompleted
                    ? "Completed"
                    : isCurrent
                      ? "In Progress"
                      : "Upcoming"}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
