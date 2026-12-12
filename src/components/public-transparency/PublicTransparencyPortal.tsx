"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  FileText,
  Filter,
  FlaskConical,
  IndianRupee,
  LockOpen,
  MapPin,
  RotateCcw,
  Scale,
  ShieldCheck,
  Sprout,
  Users,
} from "lucide-react";
import { SamagnaLogo } from "@/components/brand/SamagnaLogo";
import {
  CollectionTrendChart,
  QualityTrendChart,
  SparklineTrend,
} from "@/components/public-transparency/TransparencyCharts";
import { buildPublicReportCsv } from "@/components/public-transparency/TransparencyReportsExport";
import {
  PUBLIC_TRANSPARENCY_SNAPSHOT,
  TRANSPARENCY_DISTRICTS,
  TRANSPARENCY_PRODUCE_CATEGORIES,
  TRANSPARENCY_REPORTING_PERIODS,
  TRANSPARENCY_SUPPLY_STAGES,
} from "@/data/public-transparency";
import type {
  PublicReportSpec,
  TransparencyDistrict,
  TransparencyFilterState,
} from "@/types/public-transparency";

const SECTION_LINKS = [
  { id: "overview", label: "1. Overview" },
  { id: "collection", label: "2. Collection" },
  { id: "prices", label: "3. Market Prices" },
  { id: "supply-chain", label: "4. Supply Chain" },
  { id: "shg-participation", label: "5. SHG Participation" },
  { id: "payments", label: "6. Payments" },
  { id: "quality", label: "7. Quality & QA" },
  { id: "audit-compliance", label: "8. Audit & Compliance" },
  { id: "reports", label: "9. Public Reports" },
];

const INITIAL_FILTERS: TransparencyFilterState = {
  district: "All",
  produceCategory: "All",
  reportingPeriod: "All",
  supplyChainStage: "All",
};

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function PublicTransparencyPortal() {
  const [filters, setFilters] =
    useState<TransparencyFilterState>(INITIAL_FILTERS);
  const [downloadedReportId, setDownloadedReportId] = useState<string | null>(
    null,
  );
  const [liveSummary, setLiveSummary] = useState<{
    totalVerifiedBatches: number;
    totalVerifiedNetKg: number;
    activeCollectionCentres: number;
    activeDistricts: number;
    grievanceResolutionRate: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/public/transparency", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (active && data?.aggregates) {
          setLiveSummary(data.aggregates);
        }
      } catch {
        // Keep illustrative snapshot when live database is unavailable locally
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredCollections = useMemo(() => {
    return PUBLIC_TRANSPARENCY_SNAPSHOT.collections.filter((item) => {
      if (filters.district !== "All" && item.district !== filters.district) {
        return false;
      }
      if (
        filters.produceCategory !== "All" &&
        item.produceCategory !== filters.produceCategory
      ) {
        return false;
      }
      if (
        filters.reportingPeriod !== "All" &&
        item.reportingPeriod !== filters.reportingPeriod
      ) {
        return false;
      }
      if (
        filters.supplyChainStage !== "All" &&
        (item.stageQuantitiesKg[filters.supplyChainStage] ?? 0) <= 0
      ) {
        return false;
      }
      return true;
    });
  }, [filters]);

  const filteredPrices = useMemo(() => {
    if (filters.produceCategory === "All") {
      return PUBLIC_TRANSPARENCY_SNAPSHOT.prices;
    }
    return PUBLIC_TRANSPARENCY_SNAPSHOT.prices.filter(
      (p) => p.produceCategory === filters.produceCategory,
    );
  }, [filters.produceCategory]);

  const filteredAudits = useMemo(() => {
    return PUBLIC_TRANSPARENCY_SNAPSHOT.audits.filter((audit) => {
      if (filters.district !== "All" && audit.district !== filters.district) {
        return false;
      }
      if (
        filters.reportingPeriod !== "All" &&
        audit.reportingPeriod !== filters.reportingPeriod
      ) {
        return false;
      }
      return true;
    });
  }, [filters.district, filters.reportingPeriod]);

  // Aggregated Summary Metrics (Section 1, 5, 6, 7)
  const aggregates = useMemo(() => {
    const totalCollectors = filteredCollections.reduce(
      (sum, r) => sum + r.registeredCollectors,
      0,
    );
    const totalShgs = filteredCollections.reduce(
      (sum, r) => sum + r.participatingShgs,
      0,
    );
    const totalCollectedKg = filteredCollections.reduce(
      (sum, r) => sum + r.aggregatedQuantityKg,
      0,
    );
    const districtsCovered = new Set(
      filteredCollections.map((r) => r.district),
    ).size;
    const activeCentres = filteredCollections.reduce(
      (sum, r) => sum + r.activeCentres,
      0,
    );
    const completedInspections = filteredCollections.reduce(
      (sum, r) => sum + r.completedInspections,
      0,
    );

    const totalInspectedKg = filteredCollections.reduce(
      (sum, r) => sum + r.inspectedQuantityKg,
      0,
    );
    const totalAcceptedKg = filteredCollections.reduce(
      (sum, r) => sum + r.acceptedQuantityKg,
      0,
    );
    const totalRejectedKg = filteredCollections.reduce(
      (sum, r) => sum + r.rejectedQuantityKg,
      0,
    );
    const inspectionCompletionPct =
      totalCollectedKg > 0
        ? Math.round((totalInspectedKg / totalCollectedKg) * 100)
        : 0;

    const totalPayableInr = filteredCollections.reduce(
      (sum, r) => sum + r.totalPayableInr,
      0,
    );
    const verifiedSettledInr = filteredCollections.reduce(
      (sum, r) => sum + r.verifiedSettledInr,
      0,
    );
    const pendingSettlementInr = filteredCollections.reduce(
      (sum, r) => sum + r.pendingSettlementInr,
      0,
    );
    const settlementPct =
      totalPayableInr > 0
        ? Math.round((verifiedSettledInr / totalPayableInr) * 100)
        : 0;

    return {
      totalCollectors,
      totalShgs,
      totalCollectedKg,
      districtsCovered,
      activeCentres,
      completedInspections,
      totalInspectedKg,
      totalAcceptedKg,
      totalRejectedKg,
      inspectionCompletionPct,
      totalPayableInr,
      verifiedSettledInr,
      pendingSettlementInr,
      settlementPct,
    };
  }, [filteredCollections]);

  // District-wise SHG participation aggregation (Section 5)
  const districtShgSummary = useMemo(() => {
    const byDistrict = new Map<
      TransparencyDistrict,
      { shgs: number; centres: number; collectors: number; qtyKg: number }
    >();

    for (const row of filteredCollections) {
      const prev = byDistrict.get(row.district) ?? {
        shgs: 0,
        centres: 0,
        collectors: 0,
        qtyKg: 0,
      };
      byDistrict.set(row.district, {
        shgs: prev.shgs + row.participatingShgs,
        centres: prev.centres + row.activeCentres,
        collectors: prev.collectors + row.registeredCollectors,
        qtyKg: prev.qtyKg + row.aggregatedQuantityKg,
      });
    }

    return Array.from(byDistrict.entries()).map(([district, stats]) => ({
      district,
      ...stats,
    }));
  }, [filteredCollections]);

  // Supply chain stage aggregation (Section 4)
  const stagePipeline = useMemo(() => {
    return TRANSPARENCY_SUPPLY_STAGES.map((stage, idx) => {
      const qtyKg = filteredCollections.reduce(
        (sum, r) => sum + (r.stageQuantitiesKg[stage] ?? 0),
        0,
      );
      const status =
        qtyKg === 0
          ? "No Records in Filter"
          : idx < 3
            ? "Verified & Logged (Demo)"
            : idx < 5
              ? "Active Transit / Hub (Demo)"
              : "Published to Market (Demo)";
      return { stage, qtyKg, status };
    });
  }, [filteredCollections]);

  const activeFilterCount = [
    filters.district !== "All",
    filters.produceCategory !== "All",
    filters.reportingPeriod !== "All",
    filters.supplyChainStage !== "All",
  ].filter(Boolean).length;

  const handleDownloadReport = (report: PublicReportSpec) => {
    const csv = buildPublicReportCsv(
      report.id,
      filteredCollections,
      filteredPrices,
      filteredAudits,
      TRANSPARENCY_SUPPLY_STAGES,
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = report.fileName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    setDownloadedReportId(report.id);
    window.setTimeout(() => {
      setDownloadedReportId((curr) => (curr === report.id ? null : curr));
    }, 2200);
  };

  return (
    <div className="min-h-screen bg-cream-50 text-earth-900">
      {/* Top Institutional Header */}
      <header className="sticky top-0 z-40 border-b border-warm-border bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <SamagnaLogo variant="dark" showSubtitle size="sm" href="/" />
            <span className="hidden items-center gap-1.5 rounded-full bg-leaf-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-forest-900 ring-1 ring-sage-border md:inline-flex">
              <LockOpen className="h-3.5 w-3.5 text-leaf-700" />
              Open Public Access
            </span>
          </div>

          <nav aria-label="Public Portal Navigation" className="flex items-center gap-2 sm:gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-warm-border bg-cream-50 px-3 py-2 text-xs font-semibold text-forest-900 transition-colors hover:bg-leaf-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Homepage</span>
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-sage-border bg-white px-3.5 py-2 text-xs font-semibold text-forest-900 transition-colors hover:bg-cream-50"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-forest-900 px-3.5 py-2 text-xs font-semibold text-cream-50 transition-colors hover:bg-leaf-600"
            >
              Register
            </Link>
          </nav>
        </div>

        {/* Mobile/Tablet Section Jump Bar */}
        <div className="border-t border-warm-border/80 bg-cream-50/70 px-4 py-2 xl:hidden">
          <div className="flex gap-2 overflow-x-auto pb-0.5">
            {SECTION_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                className="shrink-0 rounded-lg border border-warm-border bg-white px-3 py-1.5 text-xs font-semibold text-forest-900 hover:bg-leaf-100"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </header>

      {/* Main Content Grid with Desktop Section Sidebar */}
      <div className="mx-auto flex max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* Desktop Section Sidebar */}
        <aside className="hidden w-60 shrink-0 xl:block">
          <div className="sticky top-24 rounded-2xl border border-sage-border bg-forest-950 p-4 text-cream-50 shadow-sm">
            <p className="px-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-leaf-200">
              Transparency Sections
            </p>
            <nav
              aria-label="Transparency Section Links"
              className="mt-3 space-y-1"
            >
              {SECTION_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  className="block rounded-xl px-3 py-2 text-xs font-medium text-cream-100/85 transition-colors hover:bg-leaf-600/35 hover:text-white"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <div className="mt-5 rounded-xl border border-forest-800 bg-forest-900/80 p-3 text-[11px] leading-relaxed text-cream-100/75">
              <strong className="font-semibold text-leaf-200">
                Public Access:
              </strong>{" "}
              No login required. Aggregated governance metrics only.
            </div>
          </div>
        </aside>

        {/* Main Sections Column */}
        <main className="min-w-0 flex-1 space-y-8">
          {/* Hero & Demo Disclosure Header */}
          <section className="rounded-3xl border border-forest-800/15 bg-forest-900 p-6 text-cream-50 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-600/30 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-leaf-200 ring-1 ring-leaf-200/25">
                <Eye className="h-3.5 w-3.5" />
                SAMAGNA Public Transparency Dashboard
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 font-mono text-[11px] font-semibold text-amber-100 ring-1 ring-amber-200/30">
                <FlaskConical className="h-3.5 w-3.5" />
                DEMO DATA &bull; SAMPLE FIGURES ONLY
              </span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Open Forest Produce Supply-Chain &amp; Accountability Portal
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-cream-100/85 sm:text-base">
              Inspect aggregated seasonal forest produce collections, indicative
              price benchmarks, supply-chain progression, SHG participation,
              aggregated settlement status, quality inspection outcomes, and
              published audit summaries without signing in.
            </p>

            <div className="mt-5 rounded-2xl border border-forest-800 bg-forest-950/70 p-4 text-xs leading-relaxed text-cream-100/80">
              <strong className="font-semibold text-leaf-200">
                Public Privacy &amp; Data Integrity Notice:
              </strong>{" "}
              All statistics shown below are illustrative{" "}
              <strong>DEMO DATA</strong> structured for future Supabase /
              FastAPI integration. No individual collector identities, bank
              accounts, private investigations, or unverified AI alerts are
              exposed, and official government MSP rates are never fabricated.
            </div>
          </section>

          {/* LIVE POSTGRESQL TRANSPARENCY AGGREGATES */}
          <section
            aria-label="Live PostgreSQL Transparency Aggregates"
            className="rounded-2xl border border-[#E7E0D2] bg-[#F6F3EA] p-5 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#204B36]">
                  Live Database Aggregates (Zero PII)
                </p>
                <h2 className="font-display text-lg font-semibold text-[#102D20]">
                  Verified Supply-Chain &amp; Redressal Pulse
                </h2>
              </div>
              <span className="rounded-full bg-[#102D20] px-3 py-1 text-[11px] font-semibold text-[#F6F3EA]">
                {liveSummary ? "Connected to /api/public/transparency" : "Live API Standby"}
              </span>
            </div>

            {liveSummary ? (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div className="rounded-xl border border-[#E7E0D2] bg-white p-3">
                  <p className="text-[11px] text-[#71947B]">Verified Batches</p>
                  <p className="mt-1 text-xl font-bold text-[#102D20]">
                    {liveSummary.totalVerifiedBatches}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E7E0D2] bg-white p-3">
                  <p className="text-[11px] text-[#71947B]">Verified Net Weight</p>
                  <p className="mt-1 text-xl font-bold text-[#102D20]">
                    {liveSummary.totalVerifiedNetKg.toLocaleString("en-IN")} kg
                  </p>
                </div>
                <div className="rounded-xl border border-[#E7E0D2] bg-white p-3">
                  <p className="text-[11px] text-[#71947B]">Active Centres</p>
                  <p className="mt-1 text-xl font-bold text-[#102D20]">
                    {liveSummary.activeCollectionCentres}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E7E0D2] bg-white p-3">
                  <p className="text-[11px] text-[#71947B]">Active Districts</p>
                  <p className="mt-1 text-xl font-bold text-[#102D20]">
                    {liveSummary.activeDistricts}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E7E0D2] bg-white p-3">
                  <p className="text-[11px] text-[#71947B]">Grievance Resolution</p>
                  <p className="mt-1 text-xl font-bold text-[#102D20]">
                    {liveSummary.grievanceResolutionRate}%
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#204B36]">
                Live aggregate counters from PostgreSQL appear here automatically when connected;
                illustrative seasonal snapshots remain available below.
              </p>
            )}
          </section>

          {/* SECTION 10: GLOBAL WORKING FILTERS */}
          <section
            aria-labelledby="filters-heading"
            className="rounded-2xl border border-sage-border bg-white p-5 shadow-xs sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-leaf-700" />
                <h2
                  id="filters-heading"
                  className="font-display text-lg font-semibold text-forest-950"
                >
                  Filter Public Transparency Data
                </h2>
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-leaf-100 px-2.5 py-0.5 text-xs font-semibold text-forest-900">
                    {activeFilterCount} active
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setFilters(INITIAL_FILTERS)}
                disabled={activeFilterCount === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-warm-border bg-cream-50 px-3 py-1.5 text-xs font-semibold text-forest-900 transition-colors hover:bg-leaf-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filters
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="filter-district"
                  className="block text-xs font-semibold text-earth-700"
                >
                  District
                </label>
                <select
                  id="filter-district"
                  value={filters.district}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      district: e.target.value as TransparencyFilterState["district"],
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-warm-border bg-cream-50/50 px-3 py-2 text-xs font-medium text-forest-950 focus:border-leaf-600 focus:bg-white focus:outline-none"
                >
                  <option value="All">All Districts</option>
                  {TRANSPARENCY_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-produce"
                  className="block text-xs font-semibold text-earth-700"
                >
                  Produce Category
                </label>
                <select
                  id="filter-produce"
                  value={filters.produceCategory}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      produceCategory: e.target
                        .value as TransparencyFilterState["produceCategory"],
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-warm-border bg-cream-50/50 px-3 py-2 text-xs font-medium text-forest-950 focus:border-leaf-600 focus:bg-white focus:outline-none"
                >
                  <option value="All">All Categories</option>
                  {TRANSPARENCY_PRODUCE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-period"
                  className="block text-xs font-semibold text-earth-700"
                >
                  Reporting Period
                </label>
                <select
                  id="filter-period"
                  value={filters.reportingPeriod}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      reportingPeriod: e.target
                        .value as TransparencyFilterState["reportingPeriod"],
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-warm-border bg-cream-50/50 px-3 py-2 text-xs font-medium text-forest-950 focus:border-leaf-600 focus:bg-white focus:outline-none"
                >
                  <option value="All">All Periods</option>
                  {TRANSPARENCY_REPORTING_PERIODS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-stage"
                  className="block text-xs font-semibold text-earth-700"
                >
                  Supply Chain Stage
                </label>
                <select
                  id="filter-stage"
                  value={filters.supplyChainStage}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      supplyChainStage: e.target
                        .value as TransparencyFilterState["supplyChainStage"],
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-warm-border bg-cream-50/50 px-3 py-2 text-xs font-medium text-forest-950 focus:border-leaf-600 focus:bg-white focus:outline-none"
                >
                  <option value="All">All Stages</option>
                  {TRANSPARENCY_SUPPLY_STAGES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <p className="mt-3 text-xs text-earth-600">
              Showing{" "}
              <strong className="font-semibold text-forest-950">
                {filteredCollections.length}
              </strong>{" "}
              aggregated sample cluster records matching current filters (
              <span className="font-mono font-semibold text-leaf-700">
                DEMO DATA
              </span>
              ).
            </p>
          </section>

          {/* SECTION 1: TRANSPARENCY OVERVIEW */}
          <section id="overview" className="scroll-mt-24 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-semibold text-forest-950">
                1. Transparency Overview
              </h2>
              <span className="rounded-full bg-cream-100 px-3 py-1 font-mono text-[11px] font-semibold text-forest-900 ring-1 ring-warm-border">
                DEMO DATA
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  label: "Total Registered Collectors",
                  value: aggregates.totalCollectors.toLocaleString(),
                  note: "Aggregated cluster count (Demo Data)",
                  icon: Users,
                },
                {
                  label: "Participating SHGs",
                  value: aggregates.totalShgs.toLocaleString(),
                  note: "Active village collectives (Demo Data)",
                  icon: Building2,
                },
                {
                  label: "Total Produce Collected",
                  value: `${aggregates.totalCollectedKg.toLocaleString()} kg`,
                  note: "Aggregated NTFP volume (Demo Data)",
                  icon: Scale,
                },
                {
                  label: "Districts Covered",
                  value: String(aggregates.districtsCovered),
                  note: "Forest cluster districts (Demo Data)",
                  icon: MapPin,
                },
                {
                  label: "Active Collection Centres",
                  value: String(aggregates.activeCentres),
                  note: "Village intake points (Demo Data)",
                  icon: Sprout,
                },
                {
                  label: "Quality Inspections Completed",
                  value: String(aggregates.completedInspections),
                  note: "Verified QA batch checks (Demo Data)",
                  icon: ClipboardCheck,
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <article
                    key={card.label}
                    className="rounded-2xl border border-sage-border/70 bg-white p-5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-earth-600">
                          {card.label}
                        </p>
                        <p className="mt-2 font-display text-3xl font-semibold text-forest-950">
                          {card.value}
                        </p>
                      </div>
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-leaf-100 text-forest-900 ring-1 ring-sage-border">
                        <Icon className="h-5 w-5" />
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-warm-border pt-2.5 text-[11px]">
                      <span className="text-earth-600">{card.note}</span>
                      <span className="rounded bg-cream-50 px-1.5 py-0.5 font-mono font-semibold text-leaf-700 ring-1 ring-warm-border">
                        DEMO
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* SECTION 2: COLLECTION TRANSPARENCY */}
          <section
            id="collection"
            className="scroll-mt-24 rounded-2xl border border-sage-border/70 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-warm-border pb-4">
              <div>
                <h2 className="font-display text-2xl font-normal text-forest-950">
                  2. Where does the produce come from?
                </h2>
                <p className="mt-1 text-sm text-earth-600">
                  How much forest produce was collected by district, produce
                  type, and quarter.
                </p>
              </div>
              <span className="rounded-full bg-cream-100 px-3 py-1 font-mono text-[11px] font-semibold text-forest-900 ring-1 ring-warm-border">
                DEMO DATA
              </span>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-12">
              <div className="overflow-x-auto lg:col-span-7">
                <table className="w-full min-w-[460px] border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-warm-border bg-cream-50 text-xs font-semibold uppercase tracking-wider text-earth-600">
                      <th className="px-3.5 py-3">Produce Category</th>
                      <th className="px-3.5 py-3">District</th>
                      <th className="px-3.5 py-3">Aggregated Qty</th>
                      <th className="px-3.5 py-3">Reporting Period</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-warm-border/70">
                    {filteredCollections.map((row) => (
                      <tr key={row.id} className="hover:bg-cream-50/60">
                        <td className="px-3.5 py-3 font-semibold text-forest-950">
                          {row.produceCategory}
                        </td>
                        <td className="px-3.5 py-3 text-earth-700">
                          {row.district}
                        </td>
                        <td className="px-3.5 py-3 font-mono font-semibold text-forest-900">
                          {row.aggregatedQuantityKg.toLocaleString()} kg
                        </td>
                        <td className="px-3.5 py-3 text-earth-700">
                          {row.reportingPeriod}
                        </td>
                      </tr>
                    ))}
                    {filteredCollections.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-4 py-6 text-center text-xs text-earth-600"
                        >
                          No sample collection records match the selected
                          filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="lg:col-span-5">
                <CollectionTrendChart records={filteredCollections} />
              </div>
            </div>
          </section>

          {/* SECTION 3: PRICE TRANSPARENCY */}
          <section
            id="prices"
            className="scroll-mt-24 rounded-2xl border border-sage-border/70 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-warm-border pb-4">
              <div>
                <h2 className="font-display text-2xl font-normal text-forest-950">
                  3. What prices are paid for forest produce?
                </h2>
                <p className="mt-1 text-sm text-earth-600">
                  Indicative demo produce prices alongside verified statutory MSP
                  reference status (official MSP figures are never invented).
                </p>
              </div>
              <span className="rounded-full bg-cream-100 px-3 py-1 font-mono text-[11px] font-semibold text-forest-900 ring-1 ring-warm-border">
                DEMO DATA
              </span>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[740px] border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-warm-border bg-cream-50 text-xs font-semibold uppercase tracking-wider text-earth-600">
                    <th className="px-3.5 py-3">Forest Produce</th>
                    <th className="px-3.5 py-3">Indicative Price (Demo)</th>
                    <th className="px-3.5 py-3">MSP Reference Status</th>
                    <th className="px-3.5 py-3">Historical Trend</th>
                    <th className="px-3.5 py-3">Last Updated</th>
                    <th className="px-3.5 py-3">Data Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-warm-border/70">
                  {filteredPrices.map((price) => (
                    <tr key={price.id} className="hover:bg-cream-50/60">
                      <td className="px-3.5 py-3.5 font-semibold text-forest-950">
                        {price.produceName}
                      </td>
                      <td className="px-3.5 py-3.5">
                        <span className="font-display text-base font-semibold text-forest-900">
                          {price.indicativeMarketPrice}
                        </span>{" "}
                        <span className="text-xs text-earth-600">
                          {price.unit}
                        </span>
                      </td>
                      <td className="px-3.5 py-3.5 text-xs text-earth-700">
                        {price.mspReferenceStatus}
                      </td>
                      <td className="px-3.5 py-3.5">
                        <div className="flex items-center gap-2">
                          <SparklineTrend
                            values={price.historicalTrend}
                            label={price.produceName}
                          />
                          <span className="text-[11px] font-semibold text-leaf-700">
                            {price.trendDirection}
                          </span>
                        </div>
                      </td>
                      <td className="px-3.5 py-3.5 text-xs text-earth-700">
                        {price.lastUpdatedDate}
                      </td>
                      <td className="px-3.5 py-3.5 text-xs font-medium text-forest-900">
                        {price.dataSource}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* SECTION 4: SUPPLY CHAIN TRANSPARENCY */}
          <section
            id="supply-chain"
            className="scroll-mt-24 rounded-2xl border border-sage-border/70 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-warm-border pb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-forest-950">
                  4. Supply Chain Transparency
                </h2>
                <p className="mt-1 text-sm text-earth-600">
                  Aggregated volume progression across all six traceable
                  supply-chain stages.
                </p>
              </div>
              <span className="rounded-full bg-cream-100 px-3 py-1 font-mono text-[11px] font-semibold text-forest-900 ring-1 ring-warm-border">
                DEMO DATA
              </span>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {stagePipeline.map((item, idx) => {
                const isHighlighted =
                  filters.supplyChainStage === item.stage;
                return (
                  <article
                    key={item.stage}
                    className={`rounded-2xl border p-4 transition-colors ${
                      isHighlighted
                        ? "border-forest-900 bg-leaf-100/70 ring-2 ring-forest-900/20"
                        : "border-warm-border bg-cream-50/70"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-lg bg-forest-900 px-2.5 py-1 font-mono text-[11px] font-semibold text-cream-50">
                        STAGE 0{idx + 1}
                      </span>
                      {idx < stagePipeline.length - 1 && (
                        <ArrowRight className="h-4 w-4 text-leaf-600" />
                      )}
                    </div>
                    <h3 className="mt-3 font-display text-lg font-semibold text-forest-950">
                      {item.stage}
                    </h3>
                    <p className="mt-1 font-display text-2xl font-semibold text-leaf-700">
                      {item.qtyKg.toLocaleString()} kg
                    </p>
                    <p className="mt-1 text-xs font-medium text-earth-700">
                      {item.status}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>

          {/* SECTION 5: SHG PARTICIPATION */}
          <section
            id="shg-participation"
            className="scroll-mt-24 rounded-2xl border border-sage-border/70 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-warm-border pb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-forest-950">
                  5. SHG Participation
                </h2>
                <p className="mt-1 text-sm text-earth-600">
                  Aggregated district-level Self-Help Group participation. No
                  private member identities are displayed.
                </p>
              </div>
              <span className="rounded-full bg-cream-100 px-3 py-1 font-mono text-[11px] font-semibold text-forest-900 ring-1 ring-warm-border">
                DEMO DATA
              </span>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-cream-50 p-4">
                <p className="text-xs font-medium text-earth-600">
                  Participating SHGs (Aggregated)
                </p>
                <p className="mt-1 font-display text-2xl font-semibold text-forest-950">
                  {aggregates.totalShgs}
                </p>
              </div>
              <div className="rounded-2xl bg-cream-50 p-4">
                <p className="text-xs font-medium text-earth-600">
                  Active Collection Centres
                </p>
                <p className="mt-1 font-display text-2xl font-semibold text-forest-950">
                  {aggregates.activeCentres}
                </p>
              </div>
              <div className="rounded-2xl bg-cream-50 p-4">
                <p className="text-xs font-medium text-earth-600">
                  Reporting Period Scope
                </p>
                <p className="mt-1 text-sm font-semibold text-forest-950">
                  {filters.reportingPeriod === "All"
                    ? "Q2–Q4 2026 (Demo)"
                    : filters.reportingPeriod}
                </p>
              </div>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-warm-border bg-cream-50 text-xs font-semibold uppercase tracking-wider text-earth-600">
                    <th className="px-3.5 py-3">District</th>
                    <th className="px-3.5 py-3">Participating SHGs</th>
                    <th className="px-3.5 py-3">Active Centres</th>
                    <th className="px-3.5 py-3">Aggregated Collectors</th>
                    <th className="px-3.5 py-3">Collected Volume</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-warm-border/70">
                  {districtShgSummary.map((row) => (
                    <tr key={row.district} className="hover:bg-cream-50/60">
                      <td className="px-3.5 py-3 font-semibold text-forest-950">
                        {row.district}
                      </td>
                      <td className="px-3.5 py-3 font-mono font-semibold text-forest-900">
                        {row.shgs}
                      </td>
                      <td className="px-3.5 py-3 font-mono text-earth-700">
                        {row.centres}
                      </td>
                      <td className="px-3.5 py-3 font-mono text-earth-700">
                        {row.collectors}
                      </td>
                      <td className="px-3.5 py-3 font-mono font-semibold text-leaf-700">
                        {row.qtyKg.toLocaleString()} kg
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* SECTION 6: PAYMENT TRANSPARENCY */}
          <section
            id="payments"
            className="scroll-mt-24 rounded-2xl border border-sage-border/70 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-warm-border pb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-forest-950">
                  6. Payment Transparency (Aggregated Only)
                </h2>
                <p className="mt-1 text-sm text-earth-600">
                  Aggregated cluster settlement overview. Individual collector
                  payouts, bank details, and private transactions are strictly
                  excluded.
                </p>
              </div>
              <span className="rounded-full bg-cream-100 px-3 py-1 font-mono text-[11px] font-semibold text-forest-900 ring-1 ring-warm-border">
                DEMO DATA
              </span>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-warm-border bg-cream-50 p-4">
                <div className="flex items-center justify-between text-xs text-earth-600">
                  <span>Total Payable Amount</span>
                  <IndianRupee className="h-4 w-4 text-leaf-700" />
                </div>
                <p className="mt-2 font-display text-2xl font-semibold text-forest-950">
                  {formatInr(aggregates.totalPayableInr)}
                </p>
                <p className="mt-1 text-[11px] text-earth-600">DEMO DATA</p>
              </div>

              <div className="rounded-2xl border border-sage-border bg-leaf-100/60 p-4">
                <div className="flex items-center justify-between text-xs text-forest-900">
                  <span>Verified Settled Amount</span>
                  <CheckCircle2 className="h-4 w-4 text-leaf-700" />
                </div>
                <p className="mt-2 font-display text-2xl font-semibold text-forest-950">
                  {formatInr(aggregates.verifiedSettledInr)}
                </p>
                <p className="mt-1 text-[11px] text-leaf-700">
                  Evidence-backed target (Demo)
                </p>
              </div>

              <div className="rounded-2xl border border-warm-border bg-cream-50 p-4">
                <p className="text-xs text-earth-600">
                  Pending Settlement Amount
                </p>
                <p className="mt-2 font-display text-2xl font-semibold text-forest-950">
                  {formatInr(aggregates.pendingSettlementInr)}
                </p>
                <p className="mt-1 text-[11px] text-earth-600">
                  Awaiting verified proof (Demo)
                </p>
              </div>

              <div className="rounded-2xl border border-warm-border bg-forest-900 p-4 text-cream-50">
                <p className="text-xs text-leaf-200">Settlement Percentage</p>
                <p className="mt-2 font-display text-2xl font-semibold text-white">
                  {aggregates.settlementPct}%
                </p>
                <p className="mt-1 text-[11px] text-cream-100/75">
                  {filters.reportingPeriod === "All"
                    ? "Q2–Q4 2026 (Demo)"
                    : filters.reportingPeriod}
                </p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-5">
              <div className="flex items-center justify-between text-xs font-semibold text-forest-950">
                <span>Aggregated Verified Settlement Ratio (Demo)</span>
                <span className="font-mono">{aggregates.settlementPct}%</span>
              </div>
              <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-cream-100">
                <div
                  className="h-full rounded-full bg-leaf-600 transition-all duration-300"
                  style={{ width: `${aggregates.settlementPct}%` }}
                />
              </div>
            </div>
          </section>

          {/* SECTION 7: QUALITY AND INSPECTION */}
          <section
            id="quality"
            className="scroll-mt-24 rounded-2xl border border-sage-border/70 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-warm-border pb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-forest-950">
                  7. Quality and Inspection
                </h2>
                <p className="mt-1 text-sm text-earth-600">
                  Aggregated batch inspection completion and accepted versus
                  rejected forest produce quantities.
                </p>
              </div>
              <span className="rounded-full bg-cream-100 px-3 py-1 font-mono text-[11px] font-semibold text-forest-900 ring-1 ring-warm-border">
                DEMO DATA
              </span>
            </div>

            <div className="mt-5 grid gap-6 lg:grid-cols-12">
              <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5">
                <div className="rounded-2xl bg-cream-50 p-4">
                  <p className="text-xs text-earth-600">
                    Total Inspected Quantity
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-semibold text-forest-950">
                    {aggregates.totalInspectedKg.toLocaleString()} kg
                  </p>
                </div>
                <div className="rounded-2xl bg-leaf-100/70 p-4">
                  <p className="text-xs text-forest-900">Accepted Quantity</p>
                  <p className="mt-1.5 font-display text-2xl font-semibold text-forest-950">
                    {aggregates.totalAcceptedKg.toLocaleString()} kg
                  </p>
                </div>
                <div className="rounded-2xl bg-amber-50 p-4">
                  <p className="text-xs text-amber-900">Rejected Quantity</p>
                  <p className="mt-1.5 font-display text-2xl font-semibold text-amber-950">
                    {aggregates.totalRejectedKg.toLocaleString()} kg
                  </p>
                </div>
                <div className="rounded-2xl bg-forest-900 p-4 text-cream-50">
                  <p className="text-xs text-leaf-200">
                    Inspection Completion
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-semibold text-white">
                    {aggregates.inspectionCompletionPct}%
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7">
                <QualityTrendChart records={filteredCollections} />
              </div>
            </div>
          </section>

          {/* SECTION 8: AUDIT AND COMPLIANCE */}
          <section
            id="audit-compliance"
            className="scroll-mt-24 rounded-2xl border border-sage-border/70 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-warm-border pb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-forest-950">
                  8. Audit and Compliance
                </h2>
                <p className="mt-1 text-sm text-earth-600">
                  Published audit summaries and verified compliance reports.
                  Private investigations and unverified AI alerts are never
                  published as proven violations.
                </p>
              </div>
              <span className="rounded-full bg-cream-100 px-3 py-1 font-mono text-[11px] font-semibold text-forest-900 ring-1 ring-warm-border">
                DEMO DATA
              </span>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {filteredAudits.map((audit) => (
                <article
                  key={audit.id}
                  className="rounded-2xl border border-warm-border bg-cream-50/60 p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-100 px-2.5 py-0.5 text-[11px] font-semibold text-forest-900">
                      <ShieldCheck className="h-3.5 w-3.5 text-leaf-700" />
                      {audit.reportType}
                    </span>
                    <span className="font-mono text-[11px] text-earth-600">
                      {audit.reportDate}
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-lg font-semibold text-forest-950">
                    {audit.title}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-leaf-700">
                    {audit.district} &bull; {audit.reportingPeriod}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-earth-700">
                    {audit.publicFinding}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-warm-border pt-3 text-xs">
                    <span className="font-medium text-earth-600">
                      Corrective Action Status
                    </span>
                    <span className="rounded-md bg-white px-2.5 py-0.5 font-semibold text-forest-900 ring-1 ring-sage-border">
                      {audit.correctiveActionStatus}
                    </span>
                  </div>
                </article>
              ))}
              {filteredAudits.length === 0 && (
                <p className="col-span-2 py-4 text-center text-xs text-earth-600">
                  No published audit summaries match the selected district or
                  period filter.
                </p>
              )}
            </div>
          </section>

          {/* SECTION 9: PUBLIC REPORTS */}
          <section
            id="reports"
            className="scroll-mt-24 rounded-2xl border border-sage-border/70 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-warm-border pb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-forest-950">
                  9. Public Reports
                </h2>
                <p className="mt-1 text-sm text-earth-600">
                  Download sample CSV transparency datasets reflecting your
                  active filter view. Every file is clearly labeled as DEMO DATA.
                </p>
              </div>
              <span className="rounded-full bg-amber-50 px-3 py-1 font-mono text-[11px] font-semibold text-amber-900 ring-1 ring-amber-200">
                DEMO EXPORTS ONLY
              </span>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {PUBLIC_TRANSPARENCY_SNAPSHOT.reports.map((report) => {
                const isDownloaded = downloadedReportId === report.id;
                return (
                  <article
                    key={report.id}
                    className="flex flex-col justify-between rounded-2xl border border-warm-border bg-cream-50/70 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-forest-900 text-cream-50">
                          <FileText className="h-4 w-4" />
                        </span>
                        <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-leaf-700 ring-1 ring-warm-border">
                          DEMO DATA
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-base font-semibold text-forest-950">
                        {report.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-earth-600">
                        {report.description}
                      </p>
                    </div>

                    <div className="mt-4 border-t border-warm-border pt-3">
                      <p className="mb-2.5 text-[11px] font-medium text-earth-600">
                        {report.periodLabel}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleDownloadReport(report)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-forest-900 px-3.5 py-2 text-xs font-semibold text-cream-50 transition-colors hover:bg-leaf-600"
                      >
                        {isDownloaded ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Downloaded Sample CSV
                          </>
                        ) : (
                          <>
                            <Download className="h-3.5 w-3.5" />
                            Download CSV (Demo)
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </main>
      </div>

      {/* Public Institutional Footer */}
      <footer className="mt-10 border-t border-forest-800 bg-forest-950 px-4 py-10 text-cream-50 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <SamagnaLogo variant="light" showSubtitle size="sm" href="/" />
            <p className="mt-2 max-w-xl text-xs text-cream-100/75">
              Open Public Transparency Portal for the SAMAGNA forest produce
              ecosystem. Displayed figures are sample DEMO DATA pending live
              Supabase and FastAPI backend integration.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs font-semibold">
            <Link href="/" className="text-leaf-200 hover:text-white">
              Homepage
            </Link>
            <Link href="/login" className="text-leaf-200 hover:text-white">
              Login
            </Link>
            <Link href="/register" className="text-leaf-200 hover:text-white">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
