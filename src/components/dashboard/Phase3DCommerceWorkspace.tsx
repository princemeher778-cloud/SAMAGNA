"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Loader2,
  PackagePlus,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import type { UserRole } from "@/types/auth";

type CommerceTab = "storefront" | "orders" | "listings";

interface ListingItem {
  id: string;
  listingCode: string;
  title: string;
  saleChannel: string;
  unitWeightGrams: number;
  unitPricePaise: number;
  minOrderUnits: number;
  availableUnits: number;
  status: string;
  product: { nameEn: string; productCode: string };
  warehouse: { nameEn: string; warehouseCode: string };
  seller: { sellerCode: string; sellerCategory: string };
}

interface OrderItem {
  id: string;
  orderCode: string;
  orderChannel: string;
  totalPaise: number;
  paymentStatus: string;
  orderStatus: string;
  placedAt: string;
  items: Array<{
    id: string;
    title: string;
    quantityUnits: number;
    unitPricePaise: number;
    lineTotalPaise: number;
  }>;
  statusEvents: Array<{
    id: string;
    toStatus: string;
    notes: string | null;
    occurredAt: string;
  }>;
}

interface WarehouseInventoryOption {
  id: string;
  batch: { batchCode: string };
  product: { nameEn: string };
  availableGrams: number;
  status: string;
}

function formatInr(paise: number): string {
  return `₹${(paise / 100).toFixed(2)}`;
}

export function Phase3DCommerceWorkspace({ role }: { role: UserRole }) {
  const canManageListings =
    role === "SELLER" ||
    role === "WAREHOUSE_MANAGER" ||
    role === "COMPLIANCE_OFFICER" ||
    role === "CENTRAL_MONITOR";
  const canVerifyPayment =
    role === "COMPLIANCE_OFFICER" || role === "CENTRAL_MONITOR";
  const canFulfil =
    role === "SELLER" ||
    role === "WAREHOUSE_MANAGER" ||
    role === "COMPLIANCE_OFFICER" ||
    role === "CENTRAL_MONITOR";

  const [tab, setTab] = useState<CommerceTab>("storefront");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const [listings, setListings] = useState<ListingItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [inventoryOptions, setInventoryOptions] = useState<WarehouseInventoryOption[]>([]);

  // Order / RFQ state
  const [selectedListing, setSelectedListing] = useState<ListingItem | null>(null);
  const [orderQty, setOrderQty] = useState(1);
  const [orderType, setOrderType] = useState<"B2C_RETAIL" | "B2B_BULK">("B2C_RETAIL");
  const [businessName, setBusinessName] = useState("");
  const [rfqNotes, setRfqNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // New Listing state
  const [invId, setInvId] = useState("");
  const [listingTitle, setListingTitle] = useState("");
  const [unitWeightGrams, setUnitWeightGrams] = useState(1000);
  const [unitPriceInr, setUnitPriceInr] = useState("250");
  const [availableUnits, setAvailableUnits] = useState(10);

  // Payment ref input per order
  const [paymentRefs, setPaymentRefs] = useState<Record<string, string>>({});

  const refreshAll = useCallback(async () => {
    try {
      const [listRes, ordRes] = await Promise.all([
        fetch("/api/commerce/listings"),
        fetch("/api/commerce/orders"),
      ]);
      const listJson = await listRes.json();
      const ordJson = await ordRes.json();

      if (!listRes.ok) {
        setError(listJson.error ?? "Unable to load marketplace listings.");
      } else {
        setListings(listJson.items ?? []);
      }

      if (!ordRes.ok) {
        setError(ordJson.error ?? "Unable to load orders.");
      } else {
        setOrders(ordJson.items ?? []);
      }

      if (canManageListings) {
        const whRes = await fetch("/api/warehouse/inventory");
        if (whRes.ok) {
          const whJson = await whRes.json();
          const avail = (whJson.inventory ?? []).filter(
            (i: WarehouseInventoryOption) => i.status === "AVAILABLE" && i.availableGrams > 0,
          );
          setInventoryOptions(avail);
          if (avail.length) {
            setInvId((prev) => prev || avail[0].id);
          }
        }
      }
    } catch {
      setError("Network error while loading commerce data.");
    } finally {
      setLoading(false);
    }
  }, [canManageListings]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const [listRes, ordRes] = await Promise.all([
          fetch("/api/commerce/listings"),
          fetch("/api/commerce/orders"),
        ]);
        const listJson = await listRes.json();
        const ordJson = await ordRes.json();
        if (!active) return;

        if (!listRes.ok) {
          setError(listJson.error ?? "Unable to load marketplace listings.");
        } else {
          setListings(listJson.items ?? []);
        }
        if (!ordRes.ok) {
          setError(ordJson.error ?? "Unable to load orders.");
        } else {
          setOrders(ordJson.items ?? []);
        }

        if (canManageListings) {
          const whRes = await fetch("/api/warehouse/inventory");
          if (whRes.ok && active) {
            const whJson = await whRes.json();
            const avail = (whJson.inventory ?? []).filter(
              (i: WarehouseInventoryOption) => i.status === "AVAILABLE" && i.availableGrams > 0,
            );
            setInventoryOptions(avail);
            if (avail.length) {
              setInvId((prev) => prev || avail[0].id);
            }
          }
        }
      } catch {
        if (active) setError("Network error while loading commerce data.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [canManageListings]);

  const handlePlaceOrder = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedListing) return;
    setError(null);
    setBanner(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/commerce/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: selectedListing.id,
          quantityUnits: orderQty,
          orderType,
          businessName: businessName.trim() || undefined,
          rfqNotes: rfqNotes.trim() || undefined,
          idempotencyKey: `ord-${crypto.randomUUID()}`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Unable to place order.");
        return;
      }
      setBanner(
        `Order ${data.order.orderCode} placed (${formatInr(data.order.totalPaise)}). Payment status: ${data.order.paymentStatus}.`,
      );
      setSelectedListing(null);
      setRfqNotes("");
      setTab("orders");
      await refreshAll();
    } catch {
      setError("Network error while placing order.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateListing = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setBanner(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/commerce/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inventoryId: invId,
          title: listingTitle.trim(),
          unitWeightGrams,
          unitPricePaise: Math.round(Number(unitPriceInr) * 100),
          availableUnits,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Unable to create listing.");
        return;
      }
      setBanner(`Listing ${data.listing.listingCode} published.`);
      setListingTitle("");
      await refreshAll();
    } catch {
      setError("Network error while publishing listing.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOrderAction = async (
    orderId: string,
    action: "VERIFY_PAYMENT" | "CONFIRM" | "PACK" | "DISPATCH" | "DELIVER" | "CANCEL",
  ) => {
    setError(null);
    setBanner(null);
    try {
      const res = await fetch(`/api/commerce/orders/${orderId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          ...(action === "VERIFY_PAYMENT"
            ? { paymentReference: paymentRefs[orderId] ?? "" }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Unable to update order.");
        return;
      }
      setBanner(`Order updated (${action}).`);
      await refreshAll();
    } catch {
      setError("Network error while updating order.");
    }
  };

  return (
    <section
      aria-labelledby="phase3d-commerce-heading"
      className="space-y-4 rounded-xl border border-sage-border bg-white p-6 shadow-xs"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-warm-border pb-4 sm:flex-row sm:items-center">
        <div>
          <h2
            id="phase3d-commerce-heading"
            className="font-display text-xl font-semibold text-[#102D20]"
          >
            SAMAGNA Commercial Marketplace &amp; Orders
          </h2>
          <p className="text-xs text-earth-600">
            Stock-backed listings, B2C/B2B RFQ orders, and finance-verified fulfilment.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("storefront")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${
              tab === "storefront"
                ? "bg-[#102D20] text-[#F6F3EA]"
                : "border border-[#E7E0D2] bg-[#F6F3EA] text-[#102D20]"
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Storefront ({listings.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("orders")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${
              tab === "orders"
                ? "bg-[#102D20] text-[#F6F3EA]"
                : "border border-[#E7E0D2] bg-[#F6F3EA] text-[#102D20]"
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" />
            Orders ({orders.length})
          </button>
          {canManageListings && (
            <button
              type="button"
              onClick={() => setTab("listings")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${
                tab === "listings"
                  ? "bg-[#102D20] text-[#F6F3EA]"
                  : "border border-[#E7E0D2] bg-[#F6F3EA] text-[#102D20]"
              }`}
            >
              <PackagePlus className="h-3.5 w-3.5" />
              Publish Listing
            </button>
          )}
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
          Loading commercial catalogue...
        </div>
      ) : tab === "storefront" ? (
        <div className="space-y-4">
          {selectedListing && (
            <form
              onSubmit={handlePlaceOrder}
              className="space-y-3 rounded-2xl border border-[#204B36] bg-[#F6F3EA] p-5 text-xs"
            >
              <div className="flex items-center justify-between">
                <p className="font-display text-lg font-semibold text-[#102D20]">
                  Place Order / B2B RFQ: {selectedListing.title}
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedListing(null)}
                  className="font-semibold text-earth-700"
                >
                  Cancel
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block font-semibold text-[#102D20]">
                    Quantity (units, max {selectedListing.availableUnits})
                  </label>
                  <input
                    type="number"
                    min={selectedListing.minOrderUnits}
                    max={selectedListing.availableUnits}
                    required
                    value={orderQty}
                    onChange={(e) => setOrderQty(Math.max(1, Number(e.target.value) || 1))}
                    className="mt-1 w-full rounded-xl border border-warm-border bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#102D20]">Order Type</label>
                  <select
                    value={orderType}
                    onChange={(e) =>
                      setOrderType(e.target.value === "B2B_BULK" ? "B2B_BULK" : "B2C_RETAIL")
                    }
                    className="mt-1 w-full rounded-xl border border-warm-border bg-white px-3 py-2 text-sm"
                  >
                    <option value="B2C_RETAIL">Consumer Retail (B2C)</option>
                    <option value="B2B_BULK">Institutional / Bulk RFQ (B2B)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#102D20]">
                    Estimated Total
                  </label>
                  <p className="mt-2 font-display text-lg text-[#102D20]">
                    {formatInr(selectedListing.unitPricePaise * orderQty)}
                  </p>
                </div>
              </div>

              {orderType === "B2B_BULK" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Organisation / Business Name"
                    className="rounded-xl border border-warm-border bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={rfqNotes}
                    onChange={(e) => setRfqNotes(e.target.value)}
                    placeholder="RFQ / Delivery terms..."
                    className="rounded-xl border border-warm-border bg-white px-3 py-2 text-xs"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#102D20] px-5 py-2.5 font-semibold text-[#F6F3EA] hover:bg-[#204B36] disabled:opacity-50"
              >
                {submitting ? "Placing Order..." : "Confirm Order (Payment Pending Verification)"}
              </button>
            </form>
          )}

          {listings.length === 0 ? (
            <p className="rounded-xl border border-warm-border bg-[#F6F3EA]/60 p-4 text-xs text-earth-700">
              No stock-backed listings published yet.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {listings.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E7E0D2] bg-[#F6F3EA]/50 p-4 text-xs"
                >
                  <div>
                    <span className="font-mono text-[11px] font-semibold text-[#204B36]">
                      {item.listingCode}
                    </span>
                    <h3 className="mt-1 font-display text-lg font-semibold text-[#102D20]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-earth-700">
                      {item.product.nameEn} &bull; {(item.unitWeightGrams / 1000).toFixed(2)} kg/unit
                    </p>
                    <p className="text-earth-600">
                      Warehouse: {item.warehouse.nameEn} &bull; Available: {item.availableUnits} units
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[#E7E0D2] pt-3">
                    <span className="font-display text-lg font-semibold text-[#102D20]">
                      {formatInr(item.unitPricePaise)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedListing(item);
                        setOrderQty(item.minOrderUnits);
                      }}
                      className="rounded-lg bg-[#102D20] px-3 py-1.5 font-semibold text-[#F6F3EA] hover:bg-[#204B36]"
                    >
                      Order / RFQ
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : tab === "orders" ? (
        orders.length === 0 ? (
          <p className="rounded-xl border border-warm-border bg-[#F6F3EA]/60 p-4 text-xs text-earth-700">
            No orders found.
          </p>
        ) : (
          <div className="space-y-3">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="rounded-xl border border-[#E7E0D2] bg-[#F6F3EA]/40 p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-[#102D20]">
                      {ord.orderCode}
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold ring-1 ring-[#E7E0D2]">
                      Order: {ord.orderStatus}
                    </span>
                    <span className="rounded-full bg-[#B57C4B]/15 px-2.5 py-0.5 font-semibold text-[#102D20]">
                      Payment: {ord.paymentStatus}
                    </span>
                  </div>
                  <span className="font-display text-base font-semibold text-[#102D20]">
                    {formatInr(ord.totalPaise)}
                  </span>
                </div>

                <div className="mt-2 text-earth-700">
                  {ord.items.map((it) => (
                    <p key={it.id}>
                      {it.title} &times; {it.quantityUnits} ({formatInr(it.lineTotalPaise)})
                    </p>
                  ))}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {["PLACED", "CONFIRMED"].includes(ord.orderStatus) && (
                    <button
                      type="button"
                      onClick={() => void handleOrderAction(ord.id, "CANCEL")}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 font-semibold text-red-800 hover:bg-red-100"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel Order
                    </button>
                  )}

                  {canVerifyPayment && ord.paymentStatus !== "PAID" && ord.orderStatus !== "CANCELLED" && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        placeholder="Bank/PFMS Ref..."
                        value={paymentRefs[ord.id] ?? ""}
                        onChange={(e) =>
                          setPaymentRefs((p) => ({ ...p, [ord.id]: e.target.value }))
                        }
                        className="rounded-lg border border-warm-border bg-white px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => void handleOrderAction(ord.id, "VERIFY_PAYMENT")}
                        className="rounded-lg bg-[#204B36] px-3 py-1.5 font-semibold text-[#F6F3EA] hover:bg-[#102D20]"
                      >
                        Verify Payment
                      </button>
                    </div>
                  )}

                  {canFulfil && ord.orderStatus === "PLACED" && (
                    <button
                      type="button"
                      onClick={() => void handleOrderAction(ord.id, "CONFIRM")}
                      className="rounded-lg bg-[#102D20] px-3 py-1.5 font-semibold text-[#F6F3EA]"
                    >
                      Confirm
                    </button>
                  )}
                  {canFulfil && ord.orderStatus === "CONFIRMED" && (
                    <button
                      type="button"
                      onClick={() => void handleOrderAction(ord.id, "PACK")}
                      className="rounded-lg bg-[#102D20] px-3 py-1.5 font-semibold text-[#F6F3EA]"
                    >
                      Mark Packed
                    </button>
                  )}
                  {canFulfil && ord.orderStatus === "PACKED" && (
                    <button
                      type="button"
                      onClick={() => void handleOrderAction(ord.id, "DISPATCH")}
                      className="rounded-lg bg-[#102D20] px-3 py-1.5 font-semibold text-[#F6F3EA]"
                    >
                      Dispatch
                    </button>
                  )}
                  {canFulfil && ord.orderStatus === "DISPATCHED" && (
                    <button
                      type="button"
                      onClick={() => void handleOrderAction(ord.id, "DELIVER")}
                      className="rounded-lg bg-[#204B36] px-3 py-1.5 font-semibold text-[#F6F3EA]"
                    >
                      Mark Delivered
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <form
          onSubmit={handleCreateListing}
          className="grid gap-4 rounded-2xl border border-[#E7E0D2] bg-[#F6F3EA]/60 p-5 md:grid-cols-2"
        >
          <div>
            <label className="block text-xs font-semibold uppercase text-[#102D20]">
              Warehouse Inventory Batch
            </label>
            <select
              value={invId}
              onChange={(e) => setInvId(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-warm-border bg-white px-3 text-sm"
            >
              {inventoryOptions.length === 0 ? (
                <option value="">No available warehouse stock</option>
              ) : (
                inventoryOptions.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.batch.batchCode} &bull; {inv.product.nameEn} (Avail:{" "}
                    {(inv.availableGrams / 1000).toFixed(2)} kg)
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#102D20]">
              Listing Title
            </label>
            <input
              type="text"
              required
              value={listingTitle}
              onChange={(e) => setListingTitle(e.target.value)}
              placeholder="e.g. Wild Forest Honey (1 kg Pack)"
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-warm-border bg-white px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#102D20]">
              Unit Weight (grams)
            </label>
            <input
              type="number"
              min={100}
              required
              value={unitWeightGrams}
              onChange={(e) => setUnitWeightGrams(Math.max(100, Number(e.target.value) || 100))}
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-warm-border bg-white px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-[#102D20]">
                Price / Unit (INR)
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={unitPriceInr}
                onChange={(e) => setUnitPriceInr(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-warm-border bg-white px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#102D20]">
                Units to List
              </label>
              <input
                type="number"
                min={1}
                required
                value={availableUnits}
                onChange={(e) => setAvailableUnits(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-warm-border bg-white px-3 text-sm"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={submitting || !invId}
              className="rounded-xl bg-[#102D20] px-5 py-3 text-xs font-semibold text-[#F6F3EA] hover:bg-[#204B36] disabled:opacity-50"
            >
              {submitting ? "Publishing..." : "Publish Stock-Backed Listing"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
