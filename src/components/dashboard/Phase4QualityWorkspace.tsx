"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ClipboardCheck, RefreshCw } from "lucide-react";
import type { UserRole } from "@/types/auth";

interface PendingBatch {
  id: string;
  batchCode: string;
  totalNetGrams: number;
  totalBags: number;
  status: string;
  product: { id: string; nameEn: string; productCode: string };
  centre: { id: string; nameEn: string; centreCode: string };
}

interface InspectionHistoryItem {
  id: string;
  inspectionCode: string;
  inspectionStage: string;
  overallGrade: string | null;
  status: string;
  inspectedAt: string;
  batch: {
    id: string;
    batchCode: string;
    status: string;
    product: { nameEn: string };
  };
  moistureReadings: Array<{ moistureBps: number; instrumentRef: string | null }>;
  decision: {
    decision: string;
    rejectionReason: string | null;
    notes: string | null;
  } | null;
}

const QC_WRITE_ROLES = new Set<string>([
  "QUALITY_INSPECTOR",
  "SUPERVISOR_ADMIN",
  "SUPER_ADMIN",
]);

export function Phase4QualityWorkspace({ role }: { role: UserRole }) {
  const canInspect = QC_WRITE_ROLES.has(role);

  const [pendingBatches, setPendingBatches] = useState<PendingBatch[]>([]);
  const [inspections, setInspections] = useState<InspectionHistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [inspectionStage, setInspectionStage] = useState<
    "CENTRE_INTAKE" | "PRE_DISPATCH" | "WAREHOUSE_ARRIVAL" | "PERIODIC_STORAGE"
  >("CENTRE_INTAKE");
  const [overallGrade, setOverallGrade] = useState<
    "GRADE_A" | "GRADE_B" | "GRADE_C" | "REJECT"
  >("GRADE_A");
  const [moisturePercent, setMoisturePercent] = useState("10.5");
  const [decision, setDecision] = useState<"APPROVED" | "QUARANTINED" | "REJECTED">(
    "APPROVED",
  );
  const [rejectionReason, setRejectionReason] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/quality/inspections", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to load quality inspections.");
        return;
      }
      const batches: PendingBatch[] = data.pendingBatches ?? [];
      setPendingBatches(batches);
      setInspections(data.inspections ?? []);
      if (batches.length > 0) {
        setSelectedBatchId((prev) => prev || batches[0].id);
      }
      setError(null);
    } catch {
      setError("Network error while loading quality control queue.");
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!active) return;
      await loadData();
    })();
    return () => {
      active = false;
    };
  }, [loadData]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBatchId) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/quality/inspections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId: selectedBatchId,
          inspectionStage,
          overallGrade,
          moisturePercent: Number(moisturePercent),
          decision,
          rejectionReason:
            decision === "APPROVED" ? undefined : rejectionReason.trim(),
          notes: notes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to record quality inspection.");
        return;
      }
      setSuccess(
        `Inspection ${data.inspection.inspectionCode} recorded (${data.nextBatchStatus}).`,
      );
      setRejectionReason("");
      setNotes("");
      setSelectedBatchId("");
      await loadData();
    } catch {
      setError("Network error while submitting quality inspection.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-[#E7E0D2] bg-[#F6F3EA] p-5 text-[#102D20]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#204B36]">
            Phase 4 — Quality Control & Moisture Grading
          </p>
          <h2 className="font-serif text-xl font-bold text-[#102D20]">
            Batch Quality Inspection Queue
          </h2>
        </div>
        <button
          type="button"
          onClick={() => loadData()}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E7E0D2] bg-white px-3 py-1.5 text-xs font-semibold text-[#102D20]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          {error}
        </div>
      )}
      {success && (
        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
          {success}
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {canInspect && (
          <form
            onSubmit={handleSubmit}
            className="space-y-3 rounded-xl border border-[#E7E0D2] bg-white p-4 lg:col-span-5"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-[#102D20]">
              <ClipboardCheck className="h-4 w-4 text-[#204B36]" />
              Record Quality Inspection
            </div>

            <div>
              <label className="block text-xs font-medium text-[#204B36]">
                Batch Awaiting QC ({pendingBatches.length})
              </label>
              <select
                value={selectedBatchId}
                onChange={(e) => setSelectedBatchId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] px-3 py-2 text-xs"
              >
                {pendingBatches.length === 0 && (
                  <option value="">No batches awaiting QC</option>
                )}
                {pendingBatches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.batchCode} — {b.product.nameEn} (
                    {(b.totalNetGrams / 1000).toFixed(1)} kg, {b.centre.nameEn})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-[#204B36]">Stage</label>
                <select
                  value={inspectionStage}
                  onChange={(e) =>
                    setInspectionStage(
                      e.target.value as
                        | "CENTRE_INTAKE"
                        | "PRE_DISPATCH"
                        | "WAREHOUSE_ARRIVAL"
                        | "PERIODIC_STORAGE",
                    )
                  }
                  className="mt-1 w-full rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] px-2.5 py-2 text-xs"
                >
                  <option value="CENTRE_INTAKE">Centre Intake</option>
                  <option value="PRE_DISPATCH">Pre-Dispatch</option>
                  <option value="WAREHOUSE_ARRIVAL">Warehouse Arrival</option>
                  <option value="PERIODIC_STORAGE">Periodic Storage</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#204B36]">Grade</label>
                <select
                  value={overallGrade}
                  onChange={(e) =>
                    setOverallGrade(
                      e.target.value as "GRADE_A" | "GRADE_B" | "GRADE_C" | "REJECT",
                    )
                  }
                  className="mt-1 w-full rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] px-2.5 py-2 text-xs"
                >
                  <option value="GRADE_A">Grade A</option>
                  <option value="GRADE_B">Grade B</option>
                  <option value="GRADE_C">Grade C</option>
                  <option value="REJECT">Reject</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-[#204B36]">
                  Moisture (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={moisturePercent}
                  onChange={(e) => setMoisturePercent(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#204B36]">
                  Decision
                </label>
                <select
                  value={decision}
                  onChange={(e) =>
                    setDecision(
                      e.target.value as "APPROVED" | "QUARANTINED" | "REJECTED",
                    )
                  }
                  className="mt-1 w-full rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] px-2.5 py-2 text-xs"
                >
                  <option value="APPROVED">Approve (QC_PASSED)</option>
                  <option value="QUARANTINED">Quarantine</option>
                  <option value="REJECTED">Reject (QC_REJECTED)</option>
                </select>
              </div>
            </div>

            {decision !== "APPROVED" && (
              <div>
                <label className="block text-xs font-medium text-[#204B36]">
                  Rejection / Quarantine Reason
                </label>
                <input
                  type="text"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Required when quarantining or rejecting..."
                  className="mt-1 w-full rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] px-3 py-2 text-xs"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#204B36]">
                Inspection Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional defect or sample observations..."
                className="mt-1 w-full rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] p-2.5 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !selectedBatchId}
              className="w-full rounded-xl bg-[#102D20] px-4 py-2.5 text-xs font-semibold text-[#F6F3EA] disabled:opacity-50"
            >
              {submitting ? "Recording..." : "Submit Quality Decision"}
            </button>
          </form>
        )}

        <div className={canInspect ? "space-y-3 lg:col-span-7" : "space-y-3 lg:col-span-12"}>
          <h3 className="text-sm font-bold text-[#102D20]">
            Recent Quality Inspections ({inspections.length})
          </h3>
          {inspections.length === 0 ? (
            <div className="rounded-xl border border-[#E7E0D2] bg-white p-6 text-center text-xs text-[#204B36]">
              No quality inspections recorded yet in your scope.
            </div>
          ) : (
            inspections.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#E7E0D2] bg-white p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#102D20]">
                    {item.inspectionCode} • {item.batch.batchCode}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E7E0D2] px-2.5 py-0.5 text-[11px] font-semibold text-[#102D20]">
                    <CheckCircle2 className="h-3 w-3 text-[#204B36]" />
                    {item.status} ({item.overallGrade ?? "N/A"})
                  </span>
                </div>
                <p className="mt-1 text-[#204B36]">
                  {item.batch.product.nameEn} • Stage: {item.inspectionStage}
                  {item.moistureReadings[0]
                    ? ` • Moisture: ${(item.moistureReadings[0].moistureBps / 100).toFixed(2)}%`
                    : ""}
                </p>
                {item.decision?.rejectionReason && (
                  <p className="mt-1.5 text-red-700">
                    Reason: {item.decision.rejectionReason}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
