"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRightLeft,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  PackagePlus,
} from "lucide-react";
import type { UserRole } from "@/types/auth";

type WarehouseTab = "intake" | "stock" | "transfers" | "adjustments";

interface WarehouseOption {
  id: string;
  warehouseCode: string;
  nameEn: string;
}

interface IncomingBatchOption {
  id: string;
  batchCode: string;
  totalNetGrams: number;
  totalBags: number;
  status: string;
  product: { id: string; productCode: string; nameEn: string };
  centre: { id: string; centreCode: string; nameEn: string };
}

interface InventoryRow {
  id: string;
  warehouseId: string;
  warehouse: { id: string; warehouseCode: string; nameEn: string };
  product: { id: string; productCode: string; nameEn: string };
  batch: { id: string; batchCode: string; totalNetGrams: number };
  storageBayCode: string | null;
  gradeCode: string;
  onHandGrams: number;
  availableGrams: number;
  status: string;
}

interface MovementRow {
  id: string;
  movementType: string;
  deltaGrams: number;
  balanceAfterGrams: number;
  batchCode: string;
  warehouseCode: string;
  notes: string | null;
  occurredAt: string;
}

export function Phase3CWarehouseWorkspace({ role }: { role: UserRole }) {
  const isReadOnly = role === "COLLECTION_STAFF" || role === "AUDITOR";

  const [tab, setTab] = useState<WarehouseTab>("intake");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [incomingBatches, setIncomingBatches] = useState<IncomingBatchOption[]>([]);
  const [inventory, setInventory] = useState<InventoryRow[]>([]);
  const [movements, setMovements] = useState<MovementRow[]>([]);

  // Intake form
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [selectedWarehouseId, setSelectedWarehouseId] = useState("");
  const [receivedKg, setReceivedKg] = useState("");
  const [receivedBags, setReceivedBags] = useState(1);
  const [storageBayCode, setStorageBayCode] = useState("");
  const [discrepancyReason, setDiscrepancyReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Transfer / Dispatch form
  const [sourceInvId, setSourceInvId] = useState("");
  const [transferMode, setTransferMode] = useState<"DISPATCH" | "TRANSFER">("DISPATCH");
  const [targetWhId, setTargetWhId] = useState("");
  const [dispatchKg, setDispatchKg] = useState("");
  const [transferNotes, setTransferNotes] = useState("");

  // Adjustment / Reconciliation form
  const [adjInvId, setAdjInvId] = useState("");
  const [adjDeltaKg, setAdjDeltaKg] = useState("");
  const [adjReason, setAdjReason] = useState("");
  const [physicalKg, setPhysicalKg] = useState("");

  const loadWarehouseData = useCallback(async () => {
    try {
      const res = await fetch("/api/warehouse/inventory");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to load warehouse inventory.");
        return;
      }
      setError(null);
      setWarehouses(data.warehouses ?? []);
      setIncomingBatches(data.incomingBatches ?? []);
      setInventory(data.inventory ?? []);
      setMovements(data.movements ?? []);
      if (data.warehouses?.length) {
        setSelectedWarehouseId((prev) => prev || data.warehouses[0].id);
      }
      if (data.incomingBatches?.length) {
        setSelectedBatchId((prev) => prev || data.incomingBatches[0].id);
      }
      if (data.inventory?.length) {
        setSourceInvId((prev) => prev || data.inventory[0].id);
        setAdjInvId((prev) => prev || data.inventory[0].id);
      }
    } catch {
      setError("Network error while loading warehouse data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const res = await fetch("/api/warehouse/inventory");
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error ?? "Unable to load warehouse inventory.");
          return;
        }
        setError(null);
        setWarehouses(data.warehouses ?? []);
        setIncomingBatches(data.incomingBatches ?? []);
        setInventory(data.inventory ?? []);
        setMovements(data.movements ?? []);
        if (data.warehouses?.length) {
          setSelectedWarehouseId((prev) => prev || data.warehouses[0].id);
        }
        if (data.incomingBatches?.length) {
          setSelectedBatchId((prev) => prev || data.incomingBatches[0].id);
        }
        if (data.inventory?.length) {
          setSourceInvId((prev) => prev || data.inventory[0].id);
          setAdjInvId((prev) => prev || data.inventory[0].id);
        }
      } catch {
        if (active) setError("Network error while loading warehouse data.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, []);

  const activeBatch = incomingBatches.find((b) => b.id === selectedBatchId) ?? null;
  const receivedGramsPreview =
    receivedKg && !Number.isNaN(Number(receivedKg))
      ? Math.round(Number(receivedKg) * 1000)
      : 0;
  const varianceGramsPreview = activeBatch
    ? activeBatch.totalNetGrams - receivedGramsPreview
    : 0;
  const shrinkagePercentPreview =
    activeBatch && activeBatch.totalNetGrams > 0 && receivedGramsPreview > 0
      ? ((varianceGramsPreview * 100) / activeBatch.totalNetGrams).toFixed(2)
      : "0.00";
  const isFlaggedPreview =
    activeBatch &&
    receivedGramsPreview > 0 &&
    (Number(shrinkagePercentPreview) > 2 ||
      receivedGramsPreview > activeBatch.totalNetGrams);

  const handleIntake = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setBanner(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/warehouse/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId: selectedBatchId,
          warehouseId: selectedWarehouseId,
          receivedNetGrams: Math.round(Number(receivedKg) * 1000),
          receivedBags,
          storageBayCode: storageBayCode.trim() || undefined,
          discrepancyReason: discrepancyReason.trim() || undefined,
          idempotencyKey: `wh-intake-${crypto.randomUUID()}`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to record warehouse intake.");
        return;
      }
      setBanner(
        `Intake recorded (${data.status}). Shrinkage: ${data.shrinkage.shrinkagePercent}%.`,
      );
      setReceivedKg("");
      setDiscrepancyReason("");
      await loadWarehouseData();
    } catch {
      setError("Network error during warehouse intake.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleTransfer = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setBanner(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/warehouse/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceInventoryId: sourceInvId,
          mode: transferMode,
          targetWarehouseId: transferMode === "TRANSFER" ? targetWhId : undefined,
          dispatchedGrams: Math.round(Number(dispatchKg) * 1000),
          notes: transferNotes.trim() || undefined,
          idempotencyKey: `wh-xfer-${crypto.randomUUID()}`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to process stock movement.");
        return;
      }
      setBanner(
        `${transferMode} recorded. Remaining balance: ${(data.balanceAfterGrams / 1000).toFixed(2)} kg.`,
      );
      setDispatchKg("");
      setTransferNotes("");
      await loadWarehouseData();
    } catch {
      setError("Network error during stock movement.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdjustment = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setBanner(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/warehouse/adjustments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inventoryId: adjInvId,
          adjustmentGrams: Math.round(Number(adjDeltaKg) * 1000),
          reason: adjReason.trim(),
          idempotencyKey: `wh-adj-${crypto.randomUUID()}`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to record adjustment.");
        return;
      }
      setBanner(
        `Adjustment logged. Updated balance: ${(data.balanceAfterGrams / 1000).toFixed(2)} kg.`,
      );
      setAdjDeltaKg("");
      setAdjReason("");
      await loadWarehouseData();
    } catch {
      setError("Network error during adjustment.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReconciliation = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setBanner(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/warehouse/reconciliations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inventoryId: adjInvId,
          physicalGrams: Math.round(Number(physicalKg) * 1000),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to record reconciliation.");
        return;
      }
      setBanner(
        `Reconciliation saved (${data.reconciliation.status}). Variance: ${(data.reconciliation.varianceGrams / 1000).toFixed(2)} kg.`,
      );
      setPhysicalKg("");
      await loadWarehouseData();
    } catch {
      setError("Network error during reconciliation.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="phase3c-warehouse-heading"
      className="space-y-4 rounded-xl border border-sage-border bg-white p-6 shadow-xs"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-warm-border pb-4 sm:flex-row sm:items-center">
        <div>
          <h2
            id="phase3c-warehouse-heading"
            className="font-display text-xl font-semibold text-[#102D20]"
          >
            Warehouse &amp; Supply Chain Inventory
          </h2>
          <p className="text-xs text-earth-600">
            Reweighment intake, shrinkage tracking, transfers, and audited stock ledger.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "intake", label: "Incoming & Reweigh", Icon: PackagePlus },
              { id: "stock", label: "Stock & Ledger", Icon: Boxes },
              { id: "transfers", label: "Transfers / Dispatch", Icon: ArrowRightLeft },
              { id: "adjustments", label: "Adjust & Reconcile", Icon: ClipboardCheck },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                tab === id
                  ? "bg-[#102D20] text-[#F6F3EA]"
                  : "border border-[#E7E0D2] bg-[#F6F3EA] text-[#102D20] hover:bg-[#E7E0D2]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {banner && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-sage-border bg-leaf-100/70 p-3 text-xs font-semibold text-forest-950"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-leaf-700" />
          {banner}
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-xs text-earth-700">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading warehouse records...
        </div>
      ) : tab === "intake" ? (
        <form
          onSubmit={handleIntake}
          className="grid gap-4 rounded-2xl border border-[#E7E0D2] bg-[#F6F3EA]/60 p-5 md:grid-cols-2"
        >
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D20]">
              Incoming Verified Batch
            </label>
            <select
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-warm-border bg-white px-3 text-sm"
            >
              {incomingBatches.length === 0 ? (
                <option value="">No batches awaiting intake</option>
              ) : (
                incomingBatches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.batchCode} &bull; {b.product.nameEn} ({(b.totalNetGrams / 1000).toFixed(2)} kg)
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D20]">
              Destination Warehouse
            </label>
            <select
              value={selectedWarehouseId}
              onChange={(e) => setSelectedWarehouseId(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-warm-border bg-white px-3 text-sm"
            >
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.nameEn} ({w.warehouseCode})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D20]">
              Warehouse Reweighed Net (kg)
            </label>
            <input
              type="number"
              step="0.01"
              required
              disabled={isReadOnly}
              value={receivedKg}
              onChange={(e) => setReceivedKg(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-warm-border bg-white px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D20]">
                Received Bags
              </label>
              <input
                type="number"
                min={1}
                required
                disabled={isReadOnly}
                value={receivedBags}
                onChange={(e) => setReceivedBags(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-warm-border bg-white px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D20]">
                Storage Bay Code
              </label>
              <input
                type="text"
                disabled={isReadOnly}
                value={storageBayCode}
                onChange={(e) => setStorageBayCode(e.target.value)}
                placeholder="e.g. BAY-A2"
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-warm-border bg-white px-3 text-sm"
              />
            </div>
          </div>

          {activeBatch && receivedGramsPreview > 0 && (
            <div
              className={`rounded-xl border p-3 text-xs md:col-span-2 ${
                isFlaggedPreview
                  ? "border-amber-300 bg-amber-50 text-amber-950"
                  : "border-[#71947B]/40 bg-white text-[#102D20]"
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {isFlaggedPreview && <AlertTriangle className="h-4 w-4 text-[#B57C4B]" />}
                Original Batch Weight: {(activeBatch.totalNetGrams / 1000).toFixed(2)} kg &bull;
                Variance: {(varianceGramsPreview / 1000).toFixed(2)} kg ({shrinkagePercentPreview}%)
              </div>
              {isFlaggedPreview && (
                <p className="mt-1">
                  Exceeds 2% threshold — batch will be marked QUARANTINED for review. Discrepancy reason required.
                </p>
              )}
            </div>
          )}

          {isFlaggedPreview && (
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D20]">
                Discrepancy Reason (Required)
              </label>
              <input
                type="text"
                required
                value={discrepancyReason}
                onChange={(e) => setDiscrepancyReason(e.target.value)}
                placeholder="Moisture loss, torn sack, or scale variance..."
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-warm-border bg-white px-3 text-sm"
              />
            </div>
          )}

          {!isReadOnly && (
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={submitting || !selectedBatchId || !selectedWarehouseId}
                className="rounded-xl bg-[#102D20] px-5 py-3 text-xs font-semibold text-[#F6F3EA] hover:bg-[#204B36] disabled:opacity-50"
              >
                {submitting ? "Recording Intake..." : "Confirm Reweighment & Intake"}
              </button>
            </div>
          )}
        </form>
      ) : tab === "stock" ? (
        <div className="space-y-6">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-warm-border text-[11px] font-bold uppercase text-earth-600">
                  <th className="py-2 pr-4">Batch</th>
                  <th className="py-2 pr-4">Product</th>
                  <th className="py-2 pr-4">Warehouse</th>
                  <th className="py-2 pr-4">On Hand</th>
                  <th className="py-2 pr-4">Available</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-warm-border">
                {inventory.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-2.5 pr-4 font-mono font-semibold">{inv.batch.batchCode}</td>
                    <td className="py-2.5 pr-4">{inv.product.nameEn}</td>
                    <td className="py-2.5 pr-4">{inv.warehouse.warehouseCode}</td>
                    <td className="py-2.5 pr-4">{(inv.onHandGrams / 1000).toFixed(2)} kg</td>
                    <td className="py-2.5 pr-4">{(inv.availableGrams / 1000).toFixed(2)} kg</td>
                    <td className="py-2.5 font-semibold">{inv.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-earth-600">
              Recent Stock Movements ({movements.length})
            </h3>
            <div className="mt-2 space-y-2">
              {movements.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7E0D2] bg-[#F6F3EA]/50 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-mono font-semibold text-[#102D20]">
                      {m.movementType}
                    </span>{" "}
                    &bull; {m.batchCode} ({m.warehouseCode})
                  </div>
                  <div className="font-mono">
                    {m.deltaGrams > 0 ? "+" : ""}
                    {(m.deltaGrams / 1000).toFixed(2)} kg &rarr; Bal:{" "}
                    {(m.balanceAfterGrams / 1000).toFixed(2)} kg
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : tab === "transfers" ? (
        <form
          onSubmit={handleTransfer}
          className="grid gap-4 rounded-2xl border border-[#E7E0D2] bg-[#F6F3EA]/60 p-5 md:grid-cols-2"
        >
          <div>
            <label className="block text-xs font-semibold uppercase text-[#102D20]">
              Source Inventory Batch
            </label>
            <select
              value={sourceInvId}
              onChange={(e) => setSourceInvId(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-warm-border bg-white px-3 text-sm"
            >
              {inventory.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.batch.batchCode} ({inv.warehouse.warehouseCode}) — Avail:{" "}
                  {(inv.availableGrams / 1000).toFixed(2)} kg
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#102D20]">
              Movement Mode
            </label>
            <select
              value={transferMode}
              onChange={(e) =>
                setTransferMode(e.target.value === "TRANSFER" ? "TRANSFER" : "DISPATCH")
              }
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-warm-border bg-white px-3 text-sm"
            >
              <option value="DISPATCH">Outward Dispatch</option>
              <option value="TRANSFER">Inter-Warehouse Transfer</option>
            </select>
          </div>

          {transferMode === "TRANSFER" && (
            <div>
              <label className="block text-xs font-semibold uppercase text-[#102D20]">
                Target Warehouse
              </label>
              <select
                value={targetWhId}
                onChange={(e) => setTargetWhId(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-warm-border bg-white px-3 text-sm"
              >
                <option value="">Select destination warehouse</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.nameEn} ({w.warehouseCode})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase text-[#102D20]">
              Quantity (kg)
            </label>
            <input
              type="number"
              step="0.01"
              required
              disabled={isReadOnly}
              value={dispatchKg}
              onChange={(e) => setDispatchKg(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-warm-border bg-white px-3 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <input
              type="text"
              disabled={isReadOnly}
              value={transferNotes}
              onChange={(e) => setTransferNotes(e.target.value)}
              placeholder="Waybill or dispatch notes..."
              className="min-h-[42px] w-full rounded-xl border border-warm-border bg-white px-3 text-sm"
            />
          </div>

          {!isReadOnly && (
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={submitting || !sourceInvId}
                className="rounded-xl bg-[#102D20] px-5 py-3 text-xs font-semibold text-[#F6F3EA] hover:bg-[#204B36] disabled:opacity-50"
              >
                {submitting ? "Processing..." : `Confirm ${transferMode}`}
              </button>
            </div>
          )}
        </form>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <form
            onSubmit={handleAdjustment}
            className="space-y-3 rounded-2xl border border-[#E7E0D2] bg-[#F6F3EA]/60 p-5"
          >
            <h3 className="text-sm font-semibold text-[#102D20]">
              Authorized Stock Adjustment
            </h3>
            <select
              value={adjInvId}
              onChange={(e) => setAdjInvId(e.target.value)}
              className="min-h-[40px] w-full rounded-xl border border-warm-border bg-white px-3 text-xs"
            >
              {inventory.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.batch.batchCode} ({(inv.onHandGrams / 1000).toFixed(2)} kg)
                </option>
              ))}
            </select>
            <input
              type="number"
              step="0.01"
              required
              disabled={isReadOnly}
              value={adjDeltaKg}
              onChange={(e) => setAdjDeltaKg(e.target.value)}
              placeholder="Delta kg (e.g. -1.5 or +0.5)"
              className="min-h-[40px] w-full rounded-xl border border-warm-border bg-white px-3 text-xs"
            />
            <input
              type="text"
              required
              disabled={isReadOnly}
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              placeholder="Mandatory audit reason..."
              className="min-h-[40px] w-full rounded-xl border border-warm-border bg-white px-3 text-xs"
            />
            {!isReadOnly && (
              <button
                type="submit"
                disabled={submitting || !adjInvId}
                className="rounded-xl bg-[#102D20] px-4 py-2 text-xs font-semibold text-[#F6F3EA] hover:bg-[#204B36]"
              >
                Record Adjustment
              </button>
            )}
          </form>

          <form
            onSubmit={handleReconciliation}
            className="space-y-3 rounded-2xl border border-[#E7E0D2] bg-[#F6F3EA]/60 p-5"
          >
            <h3 className="text-sm font-semibold text-[#102D20]">
              Physical Stock Reconciliation
            </h3>
            <select
              value={adjInvId}
              onChange={(e) => setAdjInvId(e.target.value)}
              className="min-h-[40px] w-full rounded-xl border border-warm-border bg-white px-3 text-xs"
            >
              {inventory.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.batch.batchCode} (Book: {(inv.onHandGrams / 1000).toFixed(2)} kg)
                </option>
              ))}
            </select>
            <input
              type="number"
              step="0.01"
              required
              disabled={isReadOnly}
              value={physicalKg}
              onChange={(e) => setPhysicalKg(e.target.value)}
              placeholder="Physical count (kg)"
              className="min-h-[40px] w-full rounded-xl border border-warm-border bg-white px-3 text-xs"
            />
            {!isReadOnly && (
              <button
                type="submit"
                disabled={submitting || !adjInvId}
                className="rounded-xl bg-[#204B36] px-4 py-2 text-xs font-semibold text-[#F6F3EA] hover:bg-[#102D20]"
              >
                Record Reconciliation
              </button>
            )}
          </form>
        </div>
      )}
    </section>
  );
}
