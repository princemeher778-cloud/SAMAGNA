"use client";

import { useCallback, useEffect, useState } from "react";
import { MapPin, RefreshCw, Truck } from "lucide-react";
import type { UserRole } from "@/types/auth";

interface ShipmentView {
  id: string;
  shipmentCode: string;
  status: string;
  sealTagRef: string;
  dispatchedNetGrams: number;
  operator: { name: string };
  vehicle: { registrationPlate: string; vehicleType: string };
  destinationWarehouse: { nameEn: string } | null;
  items: Array<{ id: string; batch: { batchCode: string } }>;
  trackingEvents: Array<{
    id: string;
    eventType: string;
    locationLabel: string;
    occurredAt: string;
  }>;
}

interface ReadyBatch {
  id: string;
  batchCode: string;
  totalNetGrams: number;
  product: { nameEn: string };
}

interface SimpleOption {
  id: string;
  name?: string;
  nameEn?: string;
  registrationPlate?: string;
}

export function Phase4LogisticsWorkspace({ role }: { role: UserRole }) {
  const canOperate = [
    "LOGISTICS_OPERATOR",
    "WAREHOUSE_MANAGER",
    "COLLECTION_MANAGER",
    "SUPERVISOR_ADMIN",
    "SUPER_ADMIN",
  ].includes(role);

  const [shipments, setShipments] = useState<ShipmentView[]>([]);
  const [readyBatches, setReadyBatches] = useState<ReadyBatch[]>([]);
  const [operators, setOperators] = useState<SimpleOption[]>([]);
  const [vehicles, setVehicles] = useState<SimpleOption[]>([]);
  const [warehouses, setWarehouses] = useState<SimpleOption[]>([]);

  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [operatorId, setOperatorId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [sealTagRef, setSealTagRef] = useState("");
  const [grossKg, setGrossKg] = useState("");
  const [locationByShipment, setLocationByShipment] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadLogistics = useCallback(async () => {
    try {
      const res = await fetch("/api/logistics/shipments", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to load logistics shipments.");
        return;
      }
      setShipments(data.shipments ?? []);
      setReadyBatches(data.readyBatches ?? []);
      setOperators(data.operators ?? []);
      setVehicles(data.vehicles ?? []);
      setWarehouses(data.warehouses ?? []);
      if (data.readyBatches?.[0]) {
        setSelectedBatchId((prev) => prev || data.readyBatches[0].id);
      }
      if (data.operators?.[0]) setOperatorId((prev) => prev || data.operators[0].id);
      if (data.vehicles?.[0]) setVehicleId((prev) => prev || data.vehicles[0].id);
      if (data.warehouses?.[0]) setWarehouseId((prev) => prev || data.warehouses[0].id);
      setError(null);
    } catch {
      setError("Network error while loading logistics.");
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!active) return;
      await loadLogistics();
    })();
    return () => {
      active = false;
    };
  }, [loadLogistics]);

  async function handleCreateShipment(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBatchId || !operatorId || !vehicleId || !sealTagRef.trim()) {
      setError("Please select batch, operator, vehicle, and enter a seal tag.");
      return;
    }
    setBusyId("create");
    setError(null);
    setSuccess(null);
    try {
      const grossGrams = Math.round(Number(grossKg) * 1000);
      const res = await fetch("/api/logistics/shipments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operatorId,
          vehicleId,
          batchIds: [selectedBatchId],
          destinationWarehouseId: warehouseId || undefined,
          sealTagRef: sealTagRef.trim(),
          dispatchedGrossGrams: grossGrams,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create shipment.");
        return;
      }
      setSuccess(`Shipment ${data.shipment.shipmentCode} created.`);
      setSealTagRef("");
      setGrossKg("");
      setSelectedBatchId("");
      await loadLogistics();
    } catch {
      setError("Network error while creating shipment.");
    } finally {
      setBusyId(null);
    }
  }

  async function recordEvent(
    shipmentId: string,
    eventType: "DISPATCHED" | "IN_TRANSIT" | "ARRIVED_AT_WAREHOUSE",
  ) {
    const location = (locationByShipment[shipmentId] ?? "").trim() || "Transit Checkpoint";
    setBusyId(shipmentId);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/logistics/shipments/${shipmentId}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType,
          locationLabel: location,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to update shipment status.");
        return;
      }
      setSuccess(`Shipment ${data.shipmentCode} updated to ${data.status}.`);
      await loadLogistics();
    } catch {
      setError("Network error while recording transit event.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-[#E7E0D2] bg-[#F6F3EA] p-5 text-[#102D20]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#204B36]">
            Phase 4 — Logistics & Custody Tracking
          </p>
          <h2 className="font-serif text-xl font-bold text-[#102D20]">
            Shipments, Seal Tags & Transit Checkpoints
          </h2>
        </div>
        <button
          type="button"
          onClick={() => loadLogistics()}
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
        {canOperate && (
          <form
            onSubmit={handleCreateShipment}
            className="space-y-3 rounded-xl border border-[#E7E0D2] bg-white p-4 lg:col-span-5"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-[#102D20]">
              <Truck className="h-4 w-4 text-[#204B36]" />
              Create Shipment from QC-Passed Batch
            </div>

            <div>
              <label className="block text-xs font-medium text-[#204B36]">
                QC-Passed Batch ({readyBatches.length})
              </label>
              <select
                value={selectedBatchId}
                onChange={(e) => setSelectedBatchId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] px-3 py-2 text-xs"
              >
                {readyBatches.length === 0 && (
                  <option value="">No QC-passed batches ready</option>
                )}
                {readyBatches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.batchCode} — {b.product.nameEn} ({(b.totalNetGrams / 1000).toFixed(1)} kg)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-[#204B36]">Operator</label>
                <select
                  value={operatorId}
                  onChange={(e) => setOperatorId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] px-2.5 py-2 text-xs"
                >
                  {operators.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#204B36]">Vehicle</label>
                <select
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] px-2.5 py-2 text-xs"
                >
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.registrationPlate}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#204B36]">
                Destination Warehouse
              </label>
              <select
                value={warehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] px-3 py-2 text-xs"
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-[#204B36]">Seal Tag Ref</label>
                <input
                  type="text"
                  value={sealTagRef}
                  onChange={(e) => setSealTagRef(e.target.value)}
                  placeholder="SEAL-OD-001"
                  className="mt-1 w-full rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#204B36]">Gross Wt (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={grossKg}
                  onChange={(e) => setGrossKg(e.target.value)}
                  placeholder="52.0"
                  className="mt-1 w-full rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busyId === "create" || !selectedBatchId}
              className="w-full rounded-xl bg-[#102D20] px-4 py-2.5 text-xs font-semibold text-[#F6F3EA] disabled:opacity-50"
            >
              Create Shipment
            </button>
          </form>
        )}

        <div className={canOperate ? "space-y-3 lg:col-span-7" : "space-y-3 lg:col-span-12"}>
          <h3 className="text-sm font-bold text-[#102D20]">
            Active & Recent Shipments ({shipments.length})
          </h3>
          {shipments.length === 0 ? (
            <div className="rounded-xl border border-[#E7E0D2] bg-white p-6 text-center text-xs text-[#204B36]">
              No logistics shipments found in your scope.
            </div>
          ) : (
            shipments.map((s) => (
              <div
                key={s.id}
                className="rounded-xl border border-[#E7E0D2] bg-white p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#102D20]">
                    {s.shipmentCode} • Seal: {s.sealTagRef}
                  </span>
                  <span className="rounded-full bg-[#E7E0D2] px-2.5 py-0.5 text-[11px] font-semibold text-[#102D20]">
                    {s.status}
                  </span>
                </div>
                <p className="mt-1 text-[#204B36]">
                  {s.operator.name} ({s.vehicle.registrationPlate}) •{" "}
                  {(s.dispatchedNetGrams / 1000).toFixed(1)} kg
                  {s.destinationWarehouse ? ` → ${s.destinationWarehouse.nameEn}` : ""}
                </p>

                {s.trackingEvents[0] && (
                  <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[#71947B]">
                    <MapPin className="h-3 w-3" />
                    Latest: {s.trackingEvents[0].eventType} at {s.trackingEvents[0].locationLabel}
                  </p>
                )}

                {canOperate && !["DELIVERED", "DELIVERED_DISCREPANCY", "CANCELLED"].includes(s.status) && (
                  <div className="mt-3 space-y-2 border-t border-[#E7E0D2] pt-2.5">
                    <input
                      type="text"
                      value={locationByShipment[s.id] ?? ""}
                      onChange={(e) =>
                        setLocationByShipment((prev) => ({ ...prev, [s.id]: e.target.value }))
                      }
                      placeholder="Checkpoint / Warehouse location..."
                      className="w-full rounded-lg border border-[#E7E0D2] bg-[#F6F3EA] px-3 py-1.5 text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      {s.status === "CREATED" && (
                        <button
                          type="button"
                          disabled={busyId === s.id}
                          onClick={() => recordEvent(s.id, "DISPATCHED")}
                          className="rounded-lg bg-[#102D20] px-2.5 py-1 text-[11px] font-semibold text-[#F6F3EA]"
                        >
                          Mark Dispatched
                        </button>
                      )}
                      {(s.status === "DISPATCHED" || s.status === "IN_TRANSIT") && (
                        <>
                          <button
                            type="button"
                            disabled={busyId === s.id}
                            onClick={() => recordEvent(s.id, "IN_TRANSIT")}
                            className="rounded-lg border border-[#204B36] px-2.5 py-1 text-[11px] font-semibold text-[#204B36]"
                          >
                            Log Transit Checkpoint
                          </button>
                          <button
                            type="button"
                            disabled={busyId === s.id}
                            onClick={() => recordEvent(s.id, "ARRIVED_AT_WAREHOUSE")}
                            className="rounded-lg bg-[#204B36] px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Arrived at Warehouse
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
