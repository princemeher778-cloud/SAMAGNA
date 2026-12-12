"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BarChart3,
  Bot,
  Download,
  MessageSquareWarning,
  RefreshCw,
  Send,
  ShieldCheck,
} from "lucide-react";
import type { UserRole } from "@/types/auth";

interface ReportSummaryData {
  scope: { roleCode: string; districtCount: number; centreCount: number; warehouseCount: number };
  procurement: { totalCollections: number; verifiedNetGrams: number; pickupStatusCounts: Record<string, number> };
  traceability: { totalBatches: number; qrTaggedBatches: number; warehouseIntakenBatches: number; flaggedShrinkageCount: number };
  commerceAndFinance: {
    totalOrders: number;
    pendingPaymentOrders: number;
    pendingPaymentPaise: number;
    verifiedPaymentOrders: number;
    verifiedPaymentPaise: number;
    warehouseOnHandGrams: number;
  };
  grievances: { openCases: number; resolvedCases: number };
}

interface GrievanceCategoryOption {
  id: string;
  categoryCode: string;
  name: string;
  slaHours: number;
}

interface GrievanceRecord {
  id: string;
  grievanceCode: string;
  status: string;
  summary: string;
  subjectEntityType: string | null;
  submittedAt: string;
  category: { categoryCode: string; name: string; slaHours: number };
  district: { nameEn: string } | null;
  resolutions: Array<{
    id: string;
    resolutionType: string;
    resolutionSummary: string;
    remedialActionRef: string | null;
  }>;
}

interface MaitriyamMessage {
  id: string;
  sender: "user" | "maitriyam";
  text: string;
  intent?: string;
}

const REPORT_ROLES = new Set<string>([
  "SUPERVISOR_ADMIN",
  "SUPER_ADMIN",
  "AUDIT_REVIEWER",
  "COLLECTION_MANAGER",
  "WAREHOUSE_MANAGER",
  "FINANCE_INITIATOR",
  "FINANCE_APPROVER",
  "SHG_FACILITATOR",
]);

const EXPORT_ROLES = new Set<string>([
  "AUDIT_REVIEWER",
  "SUPERVISOR_ADMIN",
  "SUPER_ADMIN",
  "FINANCE_APPROVER",
]);

const GRIEVANCE_OFFICER_ROLES = new Set<string>([
  "GRIEVANCE_OFFICER",
  "SUPERVISOR_ADMIN",
]);

export function Phase3EReportsAndGrievancesWorkspace({ role }: { role: UserRole }) {
  const canViewReports = REPORT_ROLES.has(role);
  const canExport = EXPORT_ROLES.has(role);
  const isGrievanceOfficer = GRIEVANCE_OFFICER_ROLES.has(role);

  const [activeTab, setActiveTab] = useState<"reports" | "grievances" | "maitriyam">(
    canViewReports ? "reports" : "grievances",
  );

  const [summary, setSummary] = useState<ReportSummaryData | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [grievances, setGrievances] = useState<GrievanceRecord[]>([]);
  const [categories, setCategories] = useState<GrievanceCategoryOption[]>([]);
  const [grievanceError, setGrievanceError] = useState<string | null>(null);
  const [grievanceSuccess, setGrievanceSuccess] = useState<string | null>(null);

  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [subjectEntityType, setSubjectEntityType] = useState<
    "GENERAL" | "COLLECTION" | "BATCH" | "ORDER"
  >("GENERAL");
  const [grievanceSummary, setGrievanceSummary] = useState("");
  const [submittingGrievance, setSubmittingGrievance] = useState(false);

  const [actionNotesById, setActionNotesById] = useState<Record<string, string>>({});
  const [busyCaseId, setBusyCaseId] = useState<string | null>(null);

  const [maitriyamInput, setMaitriyamInput] = useState("");
  const [maitriyamLoading, setMaitriyamLoading] = useState(false);
  const msgSeqRef = useRef(0);
  const [messages, setMessages] = useState<MaitriyamMessage[]>([
    {
      id: "welcome",
      sender: "maitriyam",
      text: "Namaskar! I am Maitriyam, SAMAGNA's grounded operational assistant. Ask me about your pickups, active procurement rates, grievances, or workflow steps.",
      intent: "WELCOME",
    },
  ]);

  const loadReports = useCallback(async () => {
    if (!canViewReports) return;
    try {
      const res = await fetch("/api/reports/summary", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setSummaryError(data.error ?? "Unable to load operational summary.");
        return;
      }
      setSummary(data);
      setSummaryError(null);
    } catch {
      setSummaryError("Network error while loading operational summary.");
    }
  }, [canViewReports]);

  const loadGrievances = useCallback(async () => {
    try {
      const res = await fetch("/api/grievances", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setGrievanceError(data.error ?? "Unable to load grievances.");
        return;
      }
      setGrievances(data.cases ?? []);
      const cats: GrievanceCategoryOption[] = data.categories ?? [];
      setCategories(cats);
      if (cats.length > 0) {
        setSelectedCategoryId((prev) => prev || cats[0].id);
      }
      setGrievanceError(null);
    } catch {
      setGrievanceError("Network error while loading grievances.");
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!active) return;
      await Promise.all([loadReports(), loadGrievances()]);
    })();
    return () => {
      active = false;
    };
  }, [loadReports, loadGrievances]);

  async function handleGrievanceSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCategoryId || grievanceSummary.trim().length < 10) {
      setGrievanceError("Please select a category and enter at least 10 characters.");
      return;
    }
    setSubmittingGrievance(true);
    setGrievanceError(null);
    setGrievanceSuccess(null);
    try {
      const res = await fetch("/api/grievances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: selectedCategoryId,
          subjectEntityType,
          summary: grievanceSummary.trim(),
          isConfidential: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGrievanceError(data.error ?? "Failed to submit grievance.");
        return;
      }
      setGrievanceSuccess(
        `Grievance ${data.grievance.grievanceCode} submitted securely.`,
      );
      setGrievanceSummary("");
      await loadGrievances();
    } catch {
      setGrievanceError("Network error while submitting grievance.");
    } finally {
      setSubmittingGrievance(false);
    }
  }

  async function handleGrievanceAction(
    caseId: string,
    action: "ASSIGN" | "VERIFY" | "RESOLVE" | "APPEAL",
  ) {
    const notes = (actionNotesById[caseId] ?? "").trim();
    if (notes.length < 5) {
      setGrievanceError("Please enter at least 5 characters of notes before taking action.");
      return;
    }
    setBusyCaseId(caseId);
    setGrievanceError(null);
    setGrievanceSuccess(null);
    try {
      const res = await fetch(`/api/grievances/${caseId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          notes,
          resolutionType: action === "RESOLVE" ? "CORRECTIVE_ACTION" : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGrievanceError(data.error ?? `Action ${action} failed.`);
        return;
      }
      setGrievanceSuccess(
        `Updated ${data.grievance.grievanceCode} to ${data.grievance.status}.`,
      );
      setActionNotesById((prev) => ({ ...prev, [caseId]: "" }));
      await loadGrievances();
    } catch {
      setGrievanceError("Network error while updating grievance.");
    } finally {
      setBusyCaseId(null);
    }
  }

  async function askMaitriyam(queryText: string) {
    const trimmed = queryText.trim();
    if (trimmed.length < 2) return;
    msgSeqRef.current += 1;
    const userSeq = msgSeqRef.current;
    const userMsg: MaitriyamMessage = {
      id: `u-${userSeq}`,
      sender: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setMaitriyamInput("");
    setMaitriyamLoading(true);
    try {
      const res = await fetch("/api/assistant/maitriyam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });
      const data = await res.json();
      msgSeqRef.current += 1;
      const replySeq = msgSeqRef.current;
      setMessages((prev) => [
        ...prev,
        {
          id: `m-${replySeq}`,
          sender: "maitriyam",
          text: res.ok ? data.reply : data.error ?? "Unable to process request.",
          intent: data.intent,
        },
      ]);
    } catch {
      msgSeqRef.current += 1;
      const errSeq = msgSeqRef.current;
      setMessages((prev) => [
        ...prev,
        {
          id: `m-${errSeq}`,
          sender: "maitriyam",
          text: "Network error reaching Maitriyam assistant.",
        },
      ]);
    } finally {
      setMaitriyamLoading(false);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-[#E7E0D2] bg-[#F6F3EA] p-5 text-[#102D20]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#204B36]">
            Phase 3E — Intelligence, Grievances & Grounded Assistant
          </p>
          <h2 className="font-serif text-xl font-bold text-[#102D20]">
            Operational Reports, Grievance Redressal & Maitriyam
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {canViewReports && (
            <button
              type="button"
              onClick={() => setActiveTab("reports")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === "reports"
                  ? "bg-[#102D20] text-[#F6F3EA]"
                  : "border border-[#E7E0D2] bg-white text-[#102D20]"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Operational Summary
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab("grievances")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === "grievances"
                ? "bg-[#102D20] text-[#F6F3EA]"
                : "border border-[#E7E0D2] bg-white text-[#102D20]"
            }`}
          >
            <MessageSquareWarning className="h-3.5 w-3.5" />
            Grievance Portal
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("maitriyam")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === "maitriyam"
                ? "bg-[#102D20] text-[#F6F3EA]"
                : "border border-[#E7E0D2] bg-white text-[#102D20]"
            }`}
          >
            <Bot className="h-3.5 w-3.5" />
            Maitriyam Assistant
          </button>
        </div>
      </div>

      {activeTab === "reports" && canViewReports && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[#204B36]">
              Live database figures within your authorized scope (zero fabricated metrics).
            </p>
            <button
              type="button"
              onClick={() => loadReports()}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E7E0D2] bg-white px-2.5 py-1.5 text-xs font-medium text-[#102D20]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>

          {summaryError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {summaryError}
            </div>
          )}

          {summary && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#E7E0D2] bg-white p-4">
                <p className="text-xs font-medium text-[#71947B]">Collections & Weight</p>
                <p className="mt-1 text-2xl font-bold text-[#102D20]">
                  {(summary.procurement.verifiedNetGrams / 1000).toFixed(1)} kg
                </p>
                <p className="mt-1 text-xs text-[#204B36]">
                  {summary.procurement.totalCollections} collection record(s)
                </p>
              </div>
              <div className="rounded-xl border border-[#E7E0D2] bg-white p-4">
                <p className="text-xs font-medium text-[#71947B]">Traceability & Shrinkage</p>
                <p className="mt-1 text-2xl font-bold text-[#102D20]">
                  {summary.traceability.totalBatches} batches
                </p>
                <p className="mt-1 text-xs text-[#204B36]">
                  {summary.traceability.qrTaggedBatches} QR tagged •{" "}
                  {summary.traceability.flaggedShrinkageCount} flagged
                </p>
              </div>
              <div className="rounded-xl border border-[#E7E0D2] bg-white p-4">
                <p className="text-xs font-medium text-[#71947B]">Commercial Reconciliation</p>
                <p className="mt-1 text-2xl font-bold text-[#102D20]">
                  ₹{(summary.commerceAndFinance.verifiedPaymentPaise / 100).toFixed(2)}
                </p>
                <p className="mt-1 text-xs text-[#204B36]">
                  Verified ({summary.commerceAndFinance.verifiedPaymentOrders} orders) • Pending ₹
                  {(summary.commerceAndFinance.pendingPaymentPaise / 100).toFixed(2)}
                </p>
              </div>
              <div className="rounded-xl border border-[#E7E0D2] bg-white p-4">
                <p className="text-xs font-medium text-[#71947B]">Grievances & Stock</p>
                <p className="mt-1 text-2xl font-bold text-[#102D20]">
                  {summary.grievances.openCases} open
                </p>
                <p className="mt-1 text-xs text-[#204B36]">
                  {summary.grievances.resolvedCases} resolved •{" "}
                  {(summary.commerceAndFinance.warehouseOnHandGrams / 1000).toFixed(1)} kg in warehouse
                </p>
              </div>
            </div>
          )}

          {canExport && (
            <div className="rounded-xl border border-[#E7E0D2] bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#204B36]">
                Compliance & Audit Exports (CSV / JSON)
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(["collections", "batches", "inventory", "audit_logs"] as const).map(
                  (type) => (
                    <div key={type} className="flex items-center gap-1">
                      <a
                        href={`/api/reports/export?type=${type}&format=csv`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#204B36] px-2.5 py-1.5 text-xs font-medium text-[#F6F3EA] hover:bg-[#102D20]"
                      >
                        <Download className="h-3 w-3" />
                        {type.replace("_", " ")} CSV
                      </a>
                      <a
                        href={`/api/reports/export?type=${type}&format=json`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E7E0D2] bg-[#F6F3EA] px-2.5 py-1.5 text-xs font-medium text-[#102D20]"
                      >
                        JSON
                      </a>
                    </div>
                  ),
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "grievances" && (
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <form
            onSubmit={handleGrievanceSubmit}
            className="space-y-3 rounded-xl border border-[#E7E0D2] bg-white p-4 lg:col-span-5"
          >
            <h3 className="text-sm font-bold text-[#102D20]">File a Confidential Grievance</h3>
            <div>
              <label className="block text-xs font-medium text-[#204B36]">Category</label>
              <select
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] px-3 py-2 text-xs"
              >
                {categories.length === 0 && <option value="">No categories loaded</option>}
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} (SLA {cat.slaHours}h)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#204B36]">Related Area</label>
              <select
                value={subjectEntityType}
                onChange={(e) =>
                  setSubjectEntityType(
                    e.target.value as "GENERAL" | "COLLECTION" | "BATCH" | "ORDER",
                  )
                }
                className="mt-1 w-full rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] px-3 py-2 text-xs"
              >
                <option value="GENERAL">General / Community Support</option>
                <option value="COLLECTION">Collection & Weighment</option>
                <option value="BATCH">Batch & Quality</option>
                <option value="ORDER">Marketplace Order & Payment</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#204B36]">Description</label>
              <textarea
                rows={4}
                value={grievanceSummary}
                onChange={(e) => setGrievanceSummary(e.target.value)}
                placeholder="Describe the issue clearly (minimum 10 characters)..."
                className="mt-1 w-full rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] p-3 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={submittingGrievance || categories.length === 0}
              className="w-full rounded-xl bg-[#102D20] px-4 py-2.5 text-xs font-semibold text-[#F6F3EA] disabled:opacity-50"
            >
              {submittingGrievance ? "Submitting..." : "Submit Grievance"}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {grievanceError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {grievanceError}
              </div>
            )}
            {grievanceSuccess && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                {grievanceSuccess}
              </div>
            )}

            {grievances.length === 0 ? (
              <div className="rounded-xl border border-[#E7E0D2] bg-white p-6 text-center text-xs text-[#204B36]">
                No grievance cases found in your scope.
              </div>
            ) : (
              grievances.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#E7E0D2] bg-white p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#102D20]">
                      {item.grievanceCode}
                    </span>
                    <span className="rounded-full bg-[#E7E0D2] px-2.5 py-0.5 text-[11px] font-semibold text-[#102D20]">
                      {item.status}
                    </span>
                  </div>
                  <p className="mt-1 font-medium text-[#204B36]">
                    {item.category.name}
                    {item.district ? ` • ${item.district.nameEn}` : ""}
                  </p>
                  <p className="mt-2 text-[#102D20]">{item.summary}</p>
                  {item.resolutions[0] && (
                    <div className="mt-2 rounded-lg bg-[#F6F3EA] p-2.5 text-[11px] text-[#204B36]">
                      <strong>Resolution ({item.resolutions[0].resolutionType}):</strong>{" "}
                      {item.resolutions[0].resolutionSummary}
                    </div>
                  )}

                  {(isGrievanceOfficer || item.status === "RESOLVED") && (
                    <div className="mt-3 space-y-2 border-t border-[#E7E0D2] pt-2.5">
                      <input
                        type="text"
                        value={actionNotesById[item.id] ?? ""}
                        onChange={(e) =>
                          setActionNotesById((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        placeholder="Enter officer verification/resolution notes or appeal reason..."
                        className="w-full rounded-lg border border-[#E7E0D2] bg-[#F6F3EA] px-3 py-1.5 text-xs"
                      />
                      <div className="flex flex-wrap gap-2">
                        {isGrievanceOfficer && (
                          <>
                            <button
                              type="button"
                              disabled={busyCaseId === item.id}
                              onClick={() => handleGrievanceAction(item.id, "ASSIGN")}
                              className="rounded-lg border border-[#204B36] px-2.5 py-1 text-[11px] font-semibold text-[#204B36]"
                            >
                              Assign to Me
                            </button>
                            <button
                              type="button"
                              disabled={busyCaseId === item.id}
                              onClick={() => handleGrievanceAction(item.id, "VERIFY")}
                              className="rounded-lg border border-[#B57C4B] px-2.5 py-1 text-[11px] font-semibold text-[#B57C4B]"
                            >
                              Record Verification
                            </button>
                            <button
                              type="button"
                              disabled={busyCaseId === item.id}
                              onClick={() => handleGrievanceAction(item.id, "RESOLVE")}
                              className="rounded-lg bg-[#102D20] px-2.5 py-1 text-[11px] font-semibold text-[#F6F3EA]"
                            >
                              Resolve Case
                            </button>
                          </>
                        )}
                        {item.status === "RESOLVED" && (
                          <button
                            type="button"
                            disabled={busyCaseId === item.id}
                            onClick={() => handleGrievanceAction(item.id, "APPEAL")}
                            className="rounded-lg bg-[#B57C4B] px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Appeal Resolution
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === "maitriyam" && (
        <div className="mt-5 rounded-xl border border-[#E7E0D2] bg-white p-4">
          <div className="flex items-center gap-2 rounded-lg bg-[#F6F3EA] px-3 py-2 text-xs text-[#204B36]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#102D20]" />
            <span>
              Grounded in live SAMAGNA records within your role scope — zero fabricated policy
              or external AI speculation.
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {[
              "My pending pickups",
              "Active procurement rates",
              "My grievances",
              "Offline sync & QR help",
            ].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => askMaitriyam(prompt)}
                className="rounded-full border border-[#E7E0D2] bg-[#F6F3EA] px-3 py-1 text-xs font-medium text-[#102D20] hover:bg-[#E7E0D2]"
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="mt-4 max-h-64 space-y-2.5 overflow-y-auto rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] p-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-xl px-3.5 py-2.5 text-xs ${
                  msg.sender === "user"
                    ? "ml-auto max-w-[85%] bg-[#102D20] text-[#F6F3EA]"
                    : "mr-auto max-w-[90%] border border-[#E7E0D2] bg-white text-[#102D20]"
                }`}
              >
                <p>{msg.text}</p>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askMaitriyam(maitriyamInput);
            }}
            className="mt-3 flex gap-2"
          >
            <input
              type="text"
              value={maitriyamInput}
              onChange={(e) => setMaitriyamInput(e.target.value)}
              placeholder="Ask Maitriyam about your SAMAGNA operations..."
              className="flex-1 rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] px-3.5 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={maitriyamLoading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#102D20] px-4 py-2 text-xs font-semibold text-[#F6F3EA] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              Ask
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
