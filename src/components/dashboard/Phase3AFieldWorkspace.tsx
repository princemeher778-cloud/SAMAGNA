"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  FileDown,
  Loader2,
  Minus,
  PackageCheck,
  Plus,
  QrCode,
  Receipt,
  Scale,
  Truck,
  XCircle,
} from "lucide-react";
import { ConflictDrawer } from "@/components/sync/ConflictDrawer";
import { SyncDrawer } from "@/components/sync/SyncDrawer";
import { SyncStatusBanner } from "@/components/sync/SyncStatusBanner";
import { getOfflineDb } from "@/lib/offline/db";
import { useOfflineSync } from "@/lib/offline/useOfflineSync";
import type { UserRole } from "@/types/auth";

interface ProductOption {
  id: string;
  productCode: string;
  nameEn: string;
  nameLocal: string | null;
  benchmarkRate: {
    ratePerKgPaise: number;
    effectiveFrom: string;
    programmeName: string;
    sponsoringAgency: string;
    isOfficialGovtScheme: boolean;
  } | null;
}

interface CentreOption {
  id: string;
  centreCode: string;
  nameEn: string;
  nameLocal: string | null;
}

interface PickupRequestItem {
  id: string;
  requestCode: string;
  status: string;
  requestedQuantityKg: number;
  preferredPickupDate: string;
  preferredWindow: string;
  notes: string | null;
  product?: { id: string; productCode: string; nameEn: string; nameLocal: string | null };
  centre?: { id: string; centreCode: string; nameEn: string };
  community?: { id: string; communityCode: string; villageNameEn: string };
  collector?: { id: string; collectorCode: string; displayAlias: string };
}

interface WeighmentReceipt {
  collectionId?: string;
  receiptNumber: string;
  collectorAlias: string;
  centreName: string;
  productName: string;
  grossWeightGrams: number;
  tareWeightGrams: number;
  netWeightGrams: number;
  bagCount: number;
  preliminaryGrade: string;
  appliedRatePerKgPaise: number;
  grossValuePaise: number;
  rateSource: string;
  verificationStatus: string;
  paymentStatus: string;
  batchId?: string | null;
  batchCode: string | null;
  timestamp: string;
}

function formatInrFromPaise(paise: number): string {
  return `₹${(paise / 100).toFixed(2)}`;
}

export function Phase3AFieldWorkspace({ role }: { role: UserRole }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const [products, setProducts] = useState<ProductOption[]>([]);
  const [centres, setCentres] = useState<CentreOption[]>([]);
  const [requests, setRequests] = useState<PickupRequestItem[]>([]);

  // Collector Pickup Form State
  const [productId, setProductId] = useState("");
  const [centreId, setCentreId] = useState("");
  const [quantityKg, setQuantityKg] = useState(10);
  const [pickupDate, setPickupDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [pickupWindow, setPickupWindow] = useState<"MORNING" | "AFTERNOON" | "ANYTIME">("MORNING");
  const [notes, setNotes] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [submittingPickup, setSubmittingPickup] = useState(false);

  // Sync Drawers & QR Preview State
  const [syncDrawerOpen, setSyncDrawerOpen] = useState(false);
  const [conflictDrawerOpen, setConflictDrawerOpen] = useState(false);
  const [qrPreview, setQrPreview] = useState<{
    batchCode: string;
    verifyPath: string;
    qrDataUrl: string;
  } | null>(null);

  // Collection Staff Weighment State
  const [selectedRequestForWeighment, setSelectedRequestForWeighment] =
    useState<PickupRequestItem | null>(null);
  const [grossKg, setGrossKg] = useState("");
  const [tareKg, setTareKg] = useState("0.5");
  const [bagCount, setBagCount] = useState(1);
  const [grade, setGrade] = useState<"GRADE_A" | "GRADE_B" | "GRADE_C" | "REJECTED">("GRADE_A");
  const [createBatch, setCreateBatch] = useState(true);
  const [submittingWeighment, setSubmittingWeighment] = useState(false);
  const [latestReceipt, setLatestReceipt] = useState<WeighmentReceipt | null>(null);

  const refreshAll = useCallback(async () => {
    try {
      const [catRes, reqRes] = await Promise.all([
        fetch("/api/produce/catalogue"),
        fetch("/api/pickup-requests"),
      ]);
      const catJson = await catRes.json();
      const reqJson = await reqRes.json();
      if (!catRes.ok) {
        setError(catJson.error ?? "Unable to load produce catalogue.");
      } else {
        setProducts(catJson.products ?? []);
        setCentres(catJson.centres ?? []);
        const offlineDb = getOfflineDb();
        if (offlineDb) {
          await offlineDb.cachedCatalogue.put({
            key: "default",
            data: { products: catJson.products ?? [], centres: catJson.centres ?? [] },
            cachedAt: Date.now(),
          });
        }
        if (catJson.products?.length) {
          setProductId((prev) => prev || catJson.products[0].id);
        }
        if (catJson.centres?.length) {
          setCentreId((prev) => prev || catJson.centres[0].id);
        }
      }
      if (!reqRes.ok) {
        setError(reqJson.error ?? "Unable to load pickup requests.");
      } else {
        setRequests(reqJson.items ?? []);
      }
    } catch {
      const offlineDb = getOfflineDb();
      if (offlineDb) {
        const cached = await offlineDb.cachedCatalogue.get("default");
        const cachedData = cached?.data as
          | { products?: ProductOption[]; centres?: CentreOption[] }
          | undefined;
        if (cachedData?.products?.length) {
          setProducts(cachedData.products);
          setCentres(cachedData.centres ?? []);
          setProductId((prev) => prev || cachedData.products![0].id);
          if (cachedData.centres?.length) {
            setCentreId((prev) => prev || cachedData.centres![0].id);
          }
          setError("Offline mode: using cached produce catalogue. New submissions will queue locally.");
          return;
        }
      }
      setError("Network error while loading field operations data.");
    } finally {
      setLoading(false);
    }
  }, []);

  const offlineSync = useOfflineSync(() => {
    void refreshAll();
  });

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const [catRes, reqRes] = await Promise.all([
          fetch("/api/produce/catalogue"),
          fetch("/api/pickup-requests"),
        ]);
        const catJson = await catRes.json();
        const reqJson = await reqRes.json();
        if (!active) return;
        if (!catRes.ok) {
          setError(catJson.error ?? "Unable to load produce catalogue.");
        } else {
          setProducts(catJson.products ?? []);
          setCentres(catJson.centres ?? []);
          if (catJson.products?.length) {
            setProductId((prev) => prev || catJson.products[0].id);
          }
          if (catJson.centres?.length) {
            setCentreId((prev) => prev || catJson.centres[0].id);
          }
        }
        if (!reqRes.ok) {
          setError(reqJson.error ?? "Unable to load pickup requests.");
        } else {
          setRequests(reqJson.items ?? []);
        }
      } catch {
        if (active) setError("Network error while loading field operations data.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, []);

  const selectedProduct = products.find((p) => p.id === productId) ?? null;

  const handleCreatePickup = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setBanner(null);
    setSubmittingPickup(true);

    try {
      const idempotencyKey = `pkp-${crypto.randomUUID()}`;
      const basePayload = {
        productId,
        centreId,
        requestedQuantityKg: quantityKg,
        preferredPickupDate: pickupDate,
        preferredWindow: pickupWindow,
        notes: notes.trim() || undefined,
        idempotencyKey,
      };

      if (!navigator.onLine) {
        let attachmentLocalId: string | null = null;
        if (photoFile) {
          attachmentLocalId = await offlineSync.saveLocalAttachment(photoFile);
        }
        await offlineSync.enqueue({
          operationType: "PICKUP_CREATE",
          payload: basePayload,
          attachmentLocalId,
        });
        setBanner(
          "Saved locally in offline queue. It will sync automatically when connectivity returns.",
        );
        setNotes("");
        setPhotoFile(null);
        return;
      }

      let photoStoragePath: string | undefined;
      if (photoFile) {
        const form = new FormData();
        form.append("file", photoFile);
        form.append("contextType", "PICKUP_REQUEST");
        const upRes = await fetch("/api/uploads/evidence", {
          method: "POST",
          body: form,
        });
        const upJson = await upRes.json();
        if (!upRes.ok) {
          setError(upJson.error ?? "Photo upload failed.");
          return;
        }
        photoStoragePath = upJson.storagePath;
      }

      const res = await fetch("/api/pickup-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...basePayload,
          ...(photoStoragePath ? { photoStoragePath } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Unable to submit pickup request.");
        return;
      }
      setBanner(
        `Pickup request ${data.request.requestCode} submitted (${data.request.requestedQuantityKg} kg).`,
      );
      setNotes("");
      setPhotoFile(null);
      await refreshAll();
    } catch {
      await offlineSync.enqueue({
        operationType: "PICKUP_CREATE",
        payload: {
          productId,
          centreId,
          requestedQuantityKg: quantityKg,
          preferredPickupDate: pickupDate,
          preferredWindow: pickupWindow,
          notes: notes.trim() || undefined,
          idempotencyKey: `pkp-${crypto.randomUUID()}`,
        },
      });
      setBanner(
        "Network unavailable — saved locally in offline queue (Waiting to sync).",
      );
      setNotes("");
      setPhotoFile(null);
    } finally {
      setSubmittingPickup(false);
    }
  };

  const handleCancelPickup = async (id: string) => {
    setError(null);
    setBanner(null);
    try {
      const res = await fetch(`/api/pickup-requests/${id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Cancelled by collector from dashboard" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to cancel request.");
        return;
      }
      setBanner(`Request ${data.request.requestCode} cancelled.`);
      await refreshAll();
    } catch {
      setError("Network error while cancelling pickup request.");
    }
  };

  const handleTransition = async (
    id: string,
    action: "ACKNOWLEDGE" | "SCHEDULE" | "MARK_COLLECTED",
  ) => {
    setError(null);
    setBanner(null);
    try {
      const res = await fetch(`/api/pickup-requests/${id}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          ...(action === "SCHEDULE" ? { scheduledFor: new Date().toISOString() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to update pickup status.");
        return;
      }
      setBanner(`Request ${data.request.requestCode} updated to ${data.request.status}.`);
      await refreshAll();
    } catch {
      setError("Network error while updating pickup status.");
    }
  };

  const handleWeighmentSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedRequestForWeighment?.collector || !selectedRequestForWeighment.centre || !selectedRequestForWeighment.product) {
      return;
    }
    setError(null);
    setBanner(null);
    setSubmittingWeighment(true);

    try {
      const grossWeightGrams = Math.round(Number(grossKg) * 1000);
      const tareWeightGrams = Math.round(Number(tareKg) * 1000);
      const res = await fetch("/api/collections/weighment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pickupRequestId: selectedRequestForWeighment.id,
          centreId: selectedRequestForWeighment.centre.id,
          collectorId: selectedRequestForWeighment.collector.id,
          productId: selectedRequestForWeighment.product.id,
          grossWeightGrams,
          tareWeightGrams,
          bagCount,
          preliminaryGrade: grade,
          createBatch,
          idempotencyKey: `wgh-${crypto.randomUUID()}`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Unable to record weighment.");
        return;
      }
      setLatestReceipt(data.receipt);
      setSelectedRequestForWeighment(null);
      setGrossKg("");
      setBanner(`Weighment recorded. Receipt ${data.receipt.receiptNumber} generated.`);
      await refreshAll();
    } catch {
      setError("Network error while recording weighment.");
    } finally {
      setSubmittingWeighment(false);
    }
  };

  const computedNetPreviewKg =
    grossKg && tareKg && !Number.isNaN(Number(grossKg)) && !Number.isNaN(Number(tareKg))
      ? Math.max(0, Number(grossKg) - Number(tareKg)).toFixed(2)
      : "0.00";

  const handleIssueBatchQr = async (batchId: string) => {
    setError(null);
    try {
      const res = await fetch(`/api/batches/${batchId}/qr`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to generate batch QR.");
        return;
      }
      setQrPreview({
        batchCode: data.batchCode,
        verifyPath: data.verifyPath,
        qrDataUrl: data.qrDataUrl,
      });
    } catch {
      setError("Network error while generating batch QR.");
    }
  };

  return (
    <section
      aria-labelledby="phase3a-workspace-heading"
      className="space-y-4 rounded-xl border border-sage-border bg-white p-6 shadow-xs"
    >
      <SyncStatusBanner
        isOnline={offlineSync.isOnline}
        isSyncing={offlineSync.isSyncing}
        pendingCount={offlineSync.pendingCount}
        conflictCount={offlineSync.conflictCount}
        failedCount={offlineSync.failedCount}
        onSyncNow={() => void offlineSync.syncNow()}
        onOpenSyncDrawer={() => setSyncDrawerOpen(true)}
        onOpenConflictDrawer={() => setConflictDrawerOpen(true)}
      />

      <SyncDrawer
        open={syncDrawerOpen}
        items={offlineSync.queueItems}
        onClose={() => setSyncDrawerOpen(false)}
        onRetry={(id) => void offlineSync.retryItem(id)}
      />

      <ConflictDrawer
        open={conflictDrawerOpen}
        conflicts={offlineSync.queueItems.filter((i) => i.status === "CONFLICT")}
        onClose={() => setConflictDrawerOpen(false)}
        onKeepServer={(id) => void offlineSync.keepServerVersion(id)}
        onRetry={(id) => void offlineSync.retryItem(id)}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-warm-border pb-4">
        <div>
          <h2
            id="phase3a-workspace-heading"
            className="font-display text-xl font-semibold text-forest-950"
          >
            {role === "COLLECTOR"
              ? "Pickup Requests & Harvest Submissions"
              : role === "COLLECTION_STAFF"
                ? "Collection Centre Queue & Digital Weighment"
                : "Community Pickup Coordination"}
          </h2>
          <p className="text-xs text-earth-600">
            Live PostgreSQL workflow protected by role and community scope checks.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {banner && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-xl border border-sage-border bg-leaf-100/70 p-3 text-xs font-semibold text-forest-950"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-leaf-700" />
          {banner}
        </div>
      )}

      {loading ? (
        <div className="mt-6 flex items-center gap-2 text-xs text-earth-700">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading field operations...
        </div>
      ) : (
        <div className="mt-5 space-y-6">
          {/* Collector Pickup Request Form */}
          {role === "COLLECTOR" && (
            <form
              onSubmit={handleCreatePickup}
              className="grid gap-4 rounded-2xl border border-warm-border bg-cream-50/60 p-5 md:grid-cols-2"
            >
              <div>
                <label
                  htmlFor="pickup-product"
                  className="block text-xs font-semibold uppercase tracking-wider text-forest-900"
                >
                  Forest Produce
                </label>
                <select
                  id="pickup-product"
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-warm-border bg-white px-3.5 text-sm text-forest-950"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nameEn}
                      {p.nameLocal ? ` (${p.nameLocal})` : ""}
                    </option>
                  ))}
                </select>
                {selectedProduct?.benchmarkRate && (
                  <p className="mt-1.5 text-[11px] text-leaf-800">
                    Rate: {formatInrFromPaise(selectedProduct.benchmarkRate.ratePerKgPaise)}/kg &bull;{" "}
                    {selectedProduct.benchmarkRate.programmeName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="pickup-centre"
                  className="block text-xs font-semibold uppercase tracking-wider text-forest-900"
                >
                  Collection Centre
                </label>
                <select
                  id="pickup-centre"
                  value={centreId}
                  onChange={(e) => setCentreId(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-warm-border bg-white px-3.5 text-sm text-forest-950"
                >
                  {centres.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameEn} ({c.centreCode})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-forest-900">
                  Estimated Quantity (kg)
                </span>
                <div className="mt-1.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuantityKg((q) => Math.max(1, q - 5))}
                    aria-label="Decrease quantity by 5 kg"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-warm-border bg-white text-forest-950 hover:bg-leaf-100"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={quantityKg}
                    onChange={(e) => setQuantityKg(Math.max(0.5, Number(e.target.value) || 0.5))}
                    className="h-11 w-24 rounded-xl border border-warm-border bg-white text-center text-base font-bold text-forest-950"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantityKg((q) => q + 5)}
                    aria-label="Increase quantity by 5 kg"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-warm-border bg-white text-forest-950 hover:bg-leaf-100"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="pickup-date"
                    className="block text-xs font-semibold uppercase tracking-wider text-forest-900"
                  >
                    Preferred Date
                  </label>
                  <input
                    id="pickup-date"
                    type="date"
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-warm-border bg-white px-3 text-sm text-forest-950"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pickup-window"
                    className="block text-xs font-semibold uppercase tracking-wider text-forest-900"
                  >
                    Time Window
                  </label>
                  <select
                    id="pickup-window"
                    value={pickupWindow}
                    onChange={(e) =>
                      setPickupWindow(e.target.value as "MORNING" | "AFTERNOON" | "ANYTIME")
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-warm-border bg-white px-3 text-sm text-forest-950"
                  >
                    <option value="MORNING">Morning</option>
                    <option value="AFTERNOON">Afternoon</option>
                    <option value="ANYTIME">Anytime</option>
                  </select>
                </div>
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="pickup-notes"
                  className="block text-xs font-semibold uppercase tracking-wider text-forest-900"
                >
                  Optional Notes
                </label>
                <input
                  id="pickup-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Hamlet pickup point or sack details..."
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-warm-border bg-white px-3.5 text-sm text-forest-950"
                />
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="pickup-photo"
                  className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest-900"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Optional Produce Photo (JPEG/PNG/WebP, max 5 MB)
                </label>
                <input
                  id="pickup-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                  className="mt-1.5 block w-full text-xs text-earth-700 file:mr-3 file:rounded-lg file:border file:border-warm-border file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-forest-950"
                />
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={submittingPickup || !productId || !centreId}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-5 text-sm font-semibold text-cream-50 hover:bg-leaf-600 disabled:opacity-60"
                >
                  <Truck className="h-4 w-4" />
                  {submittingPickup ? "Submitting Pickup Request..." : "Request Produce Pickup"}
                </button>
              </div>
            </form>
          )}

          {/* Collection Receipt Display */}
          {latestReceipt && (
            <div className="rounded-2xl border border-sage-border bg-leaf-100/50 p-5 text-xs text-forest-950">
              <div className="flex items-center gap-2 font-display text-lg font-semibold">
                <Receipt className="h-5 w-5 text-leaf-700" />
                Collection Receipt: {latestReceipt.receiptNumber}
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <p>
                  <strong>Collector:</strong> {latestReceipt.collectorAlias}
                </p>
                <p>
                  <strong>Produce:</strong> {latestReceipt.productName} ({latestReceipt.preliminaryGrade})
                </p>
                <p>
                  <strong>Net Weight:</strong> {(latestReceipt.netWeightGrams / 1000).toFixed(2)} kg
                </p>
                <p>
                  <strong>Applied Rate:</strong> {formatInrFromPaise(latestReceipt.appliedRatePerKgPaise)}/kg
                </p>
                <p>
                  <strong>Gross Value:</strong> {formatInrFromPaise(latestReceipt.grossValuePaise)}
                </p>
                <p>
                  <strong>Batch:</strong> {latestReceipt.batchCode ?? "Not batched"}
                </p>
              </div>
              <p className="mt-2 text-[11px] text-earth-700">
                Payment Status: {latestReceipt.paymentStatus} &bull; Rate Source: {latestReceipt.rateSource}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {latestReceipt.collectionId && (
                  <a
                    href={`/api/collections/${latestReceipt.collectionId}/receipt.pdf`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#102D20] px-3 py-1.5 text-xs font-semibold text-[#F6F3EA] hover:bg-[#204B36]"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    Download Receipt PDF
                  </a>
                )}
                {latestReceipt.batchId && (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleIssueBatchQr(latestReceipt.batchId!)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#102D20] bg-white px-3 py-1.5 text-xs font-semibold text-[#102D20] hover:bg-[#E7E0D2]"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      View QR
                    </button>
                    <a
                      href={`/api/batches/${latestReceipt.batchId}/tag.pdf`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#102D20] bg-white px-3 py-1.5 text-xs font-semibold text-[#102D20] hover:bg-[#E7E0D2]"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      Print Tag PDF
                    </a>
                  </>
                )}
              </div>

              {qrPreview && (
                <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-warm-border bg-white p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrPreview.qrDataUrl}
                    alt={`QR code for ${qrPreview.batchCode}`}
                    className="h-28 w-28 rounded-lg border border-warm-border"
                  />
                  <div className="space-y-1 text-xs">
                    <p className="font-mono font-semibold text-[#102D20]">
                      Batch QR: {qrPreview.batchCode}
                    </p>
                    <a
                      href={qrPreview.verifyPath}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block font-semibold text-[#204B36] underline"
                    >
                      Open Public Verification Page &rarr;
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Digital Weighment Modal/Panel for Collection Staff */}
          {role === "COLLECTION_STAFF" && selectedRequestForWeighment && (
            <form
              onSubmit={handleWeighmentSubmit}
              className="space-y-4 rounded-2xl border border-forest-900/20 bg-cream-50 p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-display text-lg font-semibold text-forest-950">
                  <Scale className="h-5 w-5 text-leaf-700" />
                  Record Digital Weighment for {selectedRequestForWeighment.requestCode}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRequestForWeighment(null)}
                  className="text-xs font-semibold text-earth-700 hover:text-forest-950"
                >
                  Close
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-semibold text-forest-900">
                    Gross Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={grossKg}
                    onChange={(e) => setGrossKg(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-warm-border bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-forest-900">
                    Tare Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={tareKg}
                    onChange={(e) => setTareKg(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-warm-border bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-forest-900">
                    Bags
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={bagCount}
                    onChange={(e) => setBagCount(Math.max(1, Number(e.target.value) || 1))}
                    className="mt-1 w-full rounded-xl border border-warm-border bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-forest-900">
                    Preliminary Grade
                  </label>
                  <select
                    value={grade}
                    onChange={(e) =>
                      setGrade(e.target.value as "GRADE_A" | "GRADE_B" | "GRADE_C" | "REJECTED")
                    }
                    className="mt-1 w-full rounded-xl border border-warm-border bg-white px-3 py-2 text-sm"
                  >
                    <option value="GRADE_A">Grade A</option>
                    <option value="GRADE_B">Grade B</option>
                    <option value="GRADE_C">Grade C</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <p className="font-semibold text-forest-950">
                  Calculated Net Weight: <span className="font-mono">{computedNetPreviewKg} kg</span>{" "}
                  (Requested: {selectedRequestForWeighment.requestedQuantityKg} kg)
                </p>
                <label className="inline-flex items-center gap-2 font-medium text-earth-800">
                  <input
                    type="checkbox"
                    checked={createBatch}
                    onChange={(e) => setCreateBatch(e.target.checked)}
                    className="h-4 w-4 accent-forest-900"
                  />
                  Create linked batch (READY_FOR_QC)
                </label>
              </div>

              <button
                type="submit"
                disabled={submittingWeighment}
                className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-5 py-2.5 text-xs font-semibold text-cream-50 hover:bg-leaf-600 disabled:opacity-60"
              >
                <PackageCheck className="h-4 w-4" />
                {submittingWeighment ? "Recording Weighment..." : "Confirm Weighment & Generate Receipt"}
              </button>
            </form>
          )}

          {/* Pickup Requests List */}
          <div>
            <h3 className="text-sm font-semibold text-forest-950">
              Pickup Request History ({requests.length})
            </h3>
            {requests.length === 0 ? (
              <p className="mt-3 rounded-xl border border-warm-border bg-cream-50 p-4 text-xs text-earth-600">
                No pickup requests recorded yet.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {requests.map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warm-border bg-cream-50/40 p-4 text-xs"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-forest-950">
                          {req.requestCode}
                        </span>
                        <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-forest-900 ring-1 ring-warm-border">
                          {req.status}
                        </span>
                      </div>
                      <p className="mt-1 font-semibold text-forest-950">
                        {req.product?.nameEn ?? "Produce"} &bull; {req.requestedQuantityKg} kg
                      </p>
                      <p className="text-earth-600">
                        {req.centre?.nameEn ?? "Centre"} &bull; Preferred: {req.preferredPickupDate} ({req.preferredWindow})
                        {req.collector ? ` • ${req.collector.displayAlias}` : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {role === "COLLECTOR" &&
                        ["SUBMITTED", "ACKNOWLEDGED", "SCHEDULED"].includes(req.status) && (
                          <button
                            type="button"
                            onClick={() => void handleCancelPickup(req.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 font-semibold text-red-800 hover:bg-red-100"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel
                          </button>
                        )}

                      {(role === "COMMUNITY_REP" || role === "SHG_OPERATOR") &&
                        req.status === "SUBMITTED" && (
                          <button
                            type="button"
                            onClick={() => void handleTransition(req.id, "ACKNOWLEDGE")}
                            className="rounded-lg bg-forest-900 px-3 py-1.5 font-semibold text-cream-50 hover:bg-leaf-600"
                          >
                            Acknowledge
                          </button>
                        )}

                      {role === "COLLECTION_STAFF" &&
                        ["SUBMITTED", "ACKNOWLEDGED"].includes(req.status) && (
                          <button
                            type="button"
                            onClick={() => void handleTransition(req.id, "SCHEDULE")}
                            className="rounded-lg border border-sage-border bg-white px-3 py-1.5 font-semibold text-forest-900 hover:bg-leaf-100"
                          >
                            Schedule Pickup
                          </button>
                        )}

                      {role === "COLLECTION_STAFF" &&
                        !["ACCEPTED", "REJECTED", "CANCELLED"].includes(req.status) && (
                          <button
                            type="button"
                            onClick={() => setSelectedRequestForWeighment(req)}
                            className="rounded-lg bg-forest-900 px-3 py-1.5 font-semibold text-cream-50 hover:bg-leaf-600"
                          >
                            Record Weighment
                          </button>
                        )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
