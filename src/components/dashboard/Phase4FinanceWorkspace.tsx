"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, IndianRupee, RefreshCw, ShieldCheck } from "lucide-react";
import type { UserRole } from "@/types/auth";

interface PaymentRecordView {
  id: string;
  paymentRef: string;
  amountPaise: number;
  paymentRail: string;
  externalUtrRef: string | null;
  status: string;
  confirmedAt: string | null;
}

interface PayoutRequestView {
  id: string;
  payoutCode: string;
  payoutMethod: string;
  amountPaise: number;
  initiatedByUserId: string;
  status: string;
  initiatedAt: string;
  paymentRecords: PaymentRecordView[];
}

interface StatementItem {
  id: string;
  entitlementCode: string;
  collectorCode: string;
  acceptedNetGrams: number;
  ratePaisePerKg: number;
  calculatedPaise: number;
  payablePaise: number;
  paidPaise: number;
  pendingPaise: number;
  eligibilityStatus: string;
  paymentStatus: string;
  payoutRequests: PayoutRequestView[];
}

interface StatementTotals {
  calculatedPaise: number;
  payablePaise: number;
  paidPaise: number;
  pendingPaise: number;
}

const FINANCE_INITIATE_ROLES = new Set<string>([
  "FINANCE_INITIATOR",
  "SUPERVISOR_ADMIN",
  "CENTRAL_MONITOR",
  "COMPLIANCE_OFFICER",
]);
const FINANCE_APPROVE_ROLES = new Set<string>([
  "FINANCE_APPROVER",
  "SUPERVISOR_ADMIN",
  "CENTRAL_MONITOR",
]);

export function Phase4FinanceWorkspace({ role }: { role: UserRole }) {
  const canInitiate = FINANCE_INITIATE_ROLES.has(role);
  const canApproveOrPay = FINANCE_APPROVE_ROLES.has(role);

  const [statements, setStatements] = useState<StatementItem[]>([]);
  const [totals, setTotals] = useState<StatementTotals>({
    calculatedPaise: 0,
    payablePaise: 0,
    paidPaise: 0,
    pendingPaise: 0,
  });
  const [utrByPayoutId, setUtrByPayoutId] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadStatements = useCallback(async () => {
    try {
      const res = await fetch("/api/finance/statements", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to load financial statements.");
        return;
      }
      setStatements(data.statements ?? []);
      if (data.totals) setTotals(data.totals);
      setError(null);
    } catch {
      setError("Network error while loading financial statements.");
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!active) return;
      await loadStatements();
    })();
    return () => {
      active = false;
    };
  }, [loadStatements]);

  async function initiatePayout(entitlementId: string) {
    setBusyId(entitlementId);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/finance/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entitlementId,
          payoutMethod: "DBT_BANK",
          idempotencyKey: crypto.randomUUID(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to initiate payout request.");
        return;
      }
      setSuccess(`Initiated payout ${data.payoutRequest.payoutCode} for checker approval.`);
      await loadStatements();
    } catch {
      setError("Network error while initiating payout.");
    } finally {
      setBusyId(null);
    }
  }

  async function decidePayout(payoutId: string, decision: "APPROVED" | "REJECTED") {
    setBusyId(payoutId);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/finance/payouts/${payoutId}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          remarks:
            decision === "REJECTED"
              ? "Rejected during finance checker review."
              : "Approved for disbursement.",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to record approval decision.");
        return;
      }
      setSuccess(`Payout ${data.payoutRequest.payoutCode} ${data.payoutRequest.status}.`);
      await loadStatements();
    } catch {
      setError("Network error while recording approval.");
    } finally {
      setBusyId(null);
    }
  }

  async function recordPayment(payoutId: string) {
    const utr = (utrByPayoutId[payoutId] ?? "").trim();
    if (utr.length < 4) {
      setError("Please enter a valid UTR / transaction reference (min 4 characters).");
      return;
    }
    setBusyId(payoutId);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/finance/payouts/${payoutId}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentRail: "PFMS_DBT",
          externalUtrRef: utr,
          idempotencyKey: crypto.randomUUID(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to confirm payment.");
        return;
      }
      setSuccess(
        `Payment ${data.paymentRecord.paymentRef} confirmed (UTR: ${data.paymentRecord.externalUtrRef}).`,
      );
      setUtrByPayoutId((prev) => ({ ...prev, [payoutId]: "" }));
      await loadStatements();
    } catch {
      setError("Network error while confirming payment.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-[#E7E0D2] bg-[#F6F3EA] p-5 text-[#102D20]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#204B36]">
            Phase 4 — Collector Finance & Maker-Checker Payouts
          </p>
          <h2 className="font-serif text-xl font-bold text-[#102D20]">
            {role === "COLLECTOR"
              ? "My Collector Payment Statement"
              : "Entitlements, Maker-Checker Approvals & Payouts"}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => loadStatements()}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E7E0D2] bg-white px-3 py-1.5 text-xs font-semibold text-[#102D20]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E7E0D2] bg-white p-3.5">
          <p className="text-[11px] font-medium text-[#71947B]">Calculated Amount</p>
          <p className="mt-1 text-lg font-bold text-[#102D20]">
            ₹{(totals.calculatedPaise / 100).toFixed(2)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E7E0D2] bg-white p-3.5">
          <p className="text-[11px] font-medium text-[#71947B]">Payable (After Adj.)</p>
          <p className="mt-1 text-lg font-bold text-[#102D20]">
            ₹{(totals.payablePaise / 100).toFixed(2)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E7E0D2] bg-white p-3.5">
          <p className="text-[11px] font-medium text-[#71947B]">Actual Paid</p>
          <p className="mt-1 text-lg font-bold text-[#204B36]">
            ₹{(totals.paidPaise / 100).toFixed(2)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E7E0D2] bg-white p-3.5">
          <p className="text-[11px] font-medium text-[#71947B]">Pending Balance</p>
          <p className="mt-1 text-lg font-bold text-[#B57C4B]">
            ₹{(totals.pendingPaise / 100).toFixed(2)}
          </p>
        </div>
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

      <div className="mt-4 space-y-3">
        {statements.length === 0 ? (
          <div className="rounded-xl border border-[#E7E0D2] bg-white p-6 text-center text-xs text-[#204B36]">
            No collector entitlements or payout records found in your scope.
          </div>
        ) : (
          statements.map((item) => {
            const latestPayout = item.payoutRequests[0];
            return (
              <div
                key={item.id}
                className="rounded-xl border border-[#E7E0D2] bg-white p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono font-bold text-[#102D20]">
                    <IndianRupee className="h-3.5 w-3.5 text-[#204B36]" />
                    {item.entitlementCode} • {item.collectorCode}
                  </div>
                  <span className="rounded-full bg-[#E7E0D2] px-2.5 py-0.5 text-[11px] font-semibold text-[#102D20]">
                    {item.paymentStatus}
                  </span>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] text-[#204B36] sm:grid-cols-4">
                  <span>Weight: {(item.acceptedNetGrams / 1000).toFixed(2)} kg</span>
                  <span>Calculated: ₹{(item.calculatedPaise / 100).toFixed(2)}</span>
                  <span>Payable: ₹{(item.payablePaise / 100).toFixed(2)}</span>
                  <span>Paid: ₹{(item.paidPaise / 100).toFixed(2)}</span>
                </div>

                {canInitiate && !latestPayout && item.pendingPaise > 0 && (
                  <div className="mt-3">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => initiatePayout(item.id)}
                      className="rounded-lg bg-[#102D20] px-3 py-1.5 text-[11px] font-semibold text-[#F6F3EA] disabled:opacity-50"
                    >
                      Initiate Payout Request
                    </button>
                  </div>
                )}

                {latestPayout && (
                  <div className="mt-3 rounded-lg border border-[#E7E0D2] bg-[#F6F3EA] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-[#102D20]">
                        {latestPayout.payoutCode} • ₹
                        {(latestPayout.amountPaise / 100).toFixed(2)} ({latestPayout.payoutMethod})
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#204B36]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {latestPayout.status}
                      </span>
                    </div>

                    {canApproveOrPay && latestPayout.status === "INITIATED" && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyId === latestPayout.id}
                          onClick={() => decidePayout(latestPayout.id, "APPROVED")}
                          className="rounded-lg bg-[#204B36] px-3 py-1 text-[11px] font-semibold text-white"
                        >
                          Approve Payout (Checker)
                        </button>
                        <button
                          type="button"
                          disabled={busyId === latestPayout.id}
                          onClick={() => decidePayout(latestPayout.id, "REJECTED")}
                          className="rounded-lg border border-red-300 bg-white px-3 py-1 text-[11px] font-semibold text-red-700"
                        >
                          Reject
                        </button>
                      </div>
                    )}

                    {canApproveOrPay && latestPayout.status === "APPROVED" && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={utrByPayoutId[latestPayout.id] ?? ""}
                          onChange={(e) =>
                            setUtrByPayoutId((prev) => ({
                              ...prev,
                              [latestPayout.id]: e.target.value,
                            }))
                          }
                          placeholder="Enter PFMS / UTR Reference..."
                          className="rounded-lg border border-[#E7E0D2] bg-white px-2.5 py-1 text-xs"
                        />
                        <button
                          type="button"
                          disabled={busyId === latestPayout.id}
                          onClick={() => recordPayment(latestPayout.id)}
                          className="rounded-lg bg-[#102D20] px-3 py-1 text-[11px] font-semibold text-[#F6F3EA]"
                        >
                          Confirm Payment UTR
                        </button>
                      </div>
                    )}

                    {latestPayout.paymentRecords[0] && (
                      <p className="mt-2 flex items-center gap-1 text-[11px] font-medium text-[#204B36]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {latestPayout.paymentRecords[0].paymentRef} • Rail:{" "}
                        {latestPayout.paymentRecords[0].paymentRail} • UTR:{" "}
                        {latestPayout.paymentRecords[0].externalUtrRef ?? "N/A"}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
