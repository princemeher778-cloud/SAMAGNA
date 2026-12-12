export type TransparencyDistrict =
  | "Kandhamal"
  | "Mayurbhanj"
  | "Keonjhar"
  | "Rayagada"
  | "Koraput";

export type ProduceCategory =
  | "Wild Honey"
  | "Tamarind"
  | "Mahua"
  | "Sal Seeds"
  | "Lac & Resins";

export type ReportingPeriod =
  | "Q4 2026 (Oct–Dec)"
  | "Q3 2026 (Jul–Sep)"
  | "Q2 2026 (Apr–Jun)";

export type SupplyChainStageKey =
  | "Collection"
  | "SHG Aggregation"
  | "Quality Inspection"
  | "Transportation"
  | "Warehouse"
  | "Marketplace";

export interface CollectionTransparencyRecord {
  id: string;
  produceCategory: ProduceCategory;
  district: TransparencyDistrict;
  reportingPeriod: ReportingPeriod;
  aggregatedQuantityKg: number;
  registeredCollectors: number;
  participatingShgs: number;
  activeCentres: number;
  inspectedQuantityKg: number;
  acceptedQuantityKg: number;
  rejectedQuantityKg: number;
  completedInspections: number;
  totalPayableInr: number;
  verifiedSettledInr: number;
  pendingSettlementInr: number;
  stageQuantitiesKg: Record<SupplyChainStageKey, number>;
}

export interface PriceTransparencyRecord {
  id: string;
  produceName: string;
  produceCategory: ProduceCategory;
  indicativeMarketPrice: string;
  unit: string;
  mspReferenceStatus: string;
  historicalTrend: number[];
  trendDirection: "Up" | "Stable" | "Seasonal Dip";
  lastUpdatedDate: string;
  dataSource: string;
}

export interface AuditComplianceSummary {
  id: string;
  title: string;
  district: TransparencyDistrict;
  reportingPeriod: ReportingPeriod;
  reportType: "Published Audit Summary" | "Verified Compliance Report";
  publicFinding: string;
  correctiveActionStatus: "Completed" | "In Progress" | "Verified";
  reportDate: string;
}

export interface PublicReportSpec {
  id:
    | "district-collection"
    | "produce-summary"
    | "shg-participation"
    | "supply-chain"
    | "price-transparency"
    | "full-transparency";
  title: string;
  description: string;
  fileName: string;
  periodLabel: string;
}

export interface TransparencyFilterState {
  district: "All" | TransparencyDistrict;
  produceCategory: "All" | ProduceCategory;
  reportingPeriod: "All" | ReportingPeriod;
  supplyChainStage: "All" | SupplyChainStageKey;
}

/**
 * Future Backend DTO Contract (Supabase / FastAPI):
 * Replace static sample arrays with API responses conforming to this payload.
 */
export interface PublicTransparencySnapshot {
  isDemoData: boolean;
  collections: CollectionTransparencyRecord[];
  prices: PriceTransparencyRecord[];
  audits: AuditComplianceSummary[];
  reports: PublicReportSpec[];
}
