export type VerificationStatus =
  | "Approved"
  | "Pending Verification"
  | "Quality Checked";

export interface SummaryMetric {
  id: string;
  label: string;
  value: string;
  sublabel: string;
  tone: "deep" | "cream" | "leaf";
}

export type TrackingStageName =
  | "Submitted"
  | "Verified"
  | "SHG Aggregated"
  | "Quality Checked"
  | "Stored"
  | "Payment Processed";

export interface DemoTrackingBatch {
  batchId: string;
  produce: string;
  shgName: string;
  quantity: string;
  currentStageIndex: number; // 0-based index into TRACKING_STAGES
  updatedLabel: string;
}

export interface MarketPriceItem {
  id: string;
  name: string;
  localNote: string;
  unit: string;
  demoPrice: string;
  grade: string;
}

export interface CollectorRecord {
  id: string;
  collectorName: string;
  collectionCentre: string;
  produceName: string;
  quantityCollected: string;
  verificationStatus: VerificationStatus;
  collectionDate: string;
  lotCode: string;
}

export interface AnalyticsSlice {
  id: string;
  name: string;
  quantityKg: number;
  color: string;
}

export interface DemoOrderRecord {
  orderId: string;
  buyerLabel: string;
  produce: string;
  quantity: string;
  status: string;
  date: string;
}

export const TRACKING_STAGES: TrackingStageName[] = [
  "Submitted",
  "Verified",
  "SHG Aggregated",
  "Quality Checked",
  "Stored",
  "Payment Processed",
];

export const COMMUNITY_SUMMARY_METRICS: SummaryMetric[] = [
  {
    id: "total-collected",
    label: "Total Produce Collected",
    value: "1,420 kg",
    sublabel: "Illustrative seasonal demo total across 5 produce types",
    tone: "deep",
  },
  {
    id: "pending-verification",
    label: "Pending Verification",
    value: "185 kg",
    sublabel: "4 demo intake records awaiting center verification",
    tone: "cream",
  },
  {
    id: "approved-collections",
    label: "Approved Collections",
    value: "1,235 kg",
    sublabel: "19 demo lots cleared into SHG aggregation",
    tone: "leaf",
  },
];

export const DEMO_TRACKING_BATCHES: DemoTrackingBatch[] = [
  {
    batchId: "SMG-DEMO-204",
    produce: "Wild Forest Honey",
    shgName: "Banadurga Mahila SHG (Demo)",
    quantity: "64 kg",
    currentStageIndex: 3,
    updatedLabel: "Demo stage: Quality Checked at cluster center",
  },
  {
    batchId: "SMG-DEMO-198",
    produce: "Tamarind (Desi Pod)",
    shgName: "Kalinga Forest Collective (Demo)",
    quantity: "310 kg",
    currentStageIndex: 5,
    updatedLabel: "Demo stage: Payment Processed to collector group",
  },
  {
    batchId: "SMG-DEMO-211",
    produce: "Sun-Dried Mahua",
    shgName: "Salbani Gatherers Unit (Demo)",
    quantity: "185 kg",
    currentStageIndex: 1,
    updatedLabel: "Demo stage: Verified at village intake desk",
  },
];

export const FOREST_PRODUCE_MARKET_PRICES: MarketPriceItem[] = [
  {
    id: "tamarind",
    name: "Tamarind",
    localNote: "De-seeded & sun-cured forest pods",
    unit: "per kg",
    demoPrice: "₹85",
    grade: "Grade A (Demo)",
  },
  {
    id: "mahua",
    name: "Mahua",
    localNote: "Clean sun-dried forest blossoms",
    unit: "per kg",
    demoPrice: "₹62",
    grade: "Grade A (Demo)",
  },
  {
    id: "sal-seeds",
    name: "Sal Seeds",
    localNote: "Decorticated seasonal sal kernel",
    unit: "per kg",
    demoPrice: "₹44",
    grade: "Standard (Demo)",
  },
  {
    id: "honey",
    name: "Honey",
    localNote: "Raw multi-floral wild forest honey",
    unit: "per kg",
    demoPrice: "₹420",
    grade: "Pure Raw (Demo)",
  },
  {
    id: "lac",
    name: "Lac",
    localNote: "Natural scraped resinous sticklac",
    unit: "per kg",
    demoPrice: "₹315",
    grade: "Kusumi (Demo)",
  },
];

export const DEMO_COLLECTOR_RECORDS: CollectorRecord[] = [
  {
    id: "col-1",
    collectorName: "Lakshmi Majhi",
    collectionCentre: "Phulbani Van Kendra (Demo)",
    produceName: "Honey",
    quantityCollected: "64 kg",
    verificationStatus: "Approved",
    collectionDate: "10 Dec 2026",
    lotCode: "LOT-D104",
  },
  {
    id: "col-2",
    collectorName: "Birsing Gond",
    collectionCentre: "Similipal Foothill Hub (Demo)",
    produceName: "Tamarind",
    quantityCollected: "210 kg",
    verificationStatus: "Quality Checked",
    collectionDate: "09 Dec 2026",
    lotCode: "LOT-D102",
  },
  {
    id: "col-3",
    collectorName: "Savitri Munda",
    collectionCentre: "Keonjhar Cluster Point (Demo)",
    produceName: "Mahua",
    quantityCollected: "185 kg",
    verificationStatus: "Pending Verification",
    collectionDate: "11 Dec 2026",
    lotCode: "LOT-D109",
  },
  {
    id: "col-4",
    collectorName: "Raghunath Sabar",
    collectionCentre: "Rayagada Forest Desk (Demo)",
    produceName: "Sal Seeds",
    quantityCollected: "260 kg",
    verificationStatus: "Approved",
    collectionDate: "07 Dec 2026",
    lotCode: "LOT-D098",
  },
];

export const COLLECTION_ANALYTICS_DATA: AnalyticsSlice[] = [
  { id: "tamarind", name: "Tamarind", quantityKg: 420, color: "#123322" },
  { id: "sal-seeds", name: "Sal Seeds", quantityKg: 350, color: "#2D6A4F" },
  { id: "mahua", name: "Mahua", quantityKg: 310, color: "#52B788" },
  { id: "lac", name: "Lac", quantityKg: 190, color: "#95D5B2" },
  { id: "honey", name: "Honey", quantityKg: 150, color: "#C9A66B" },
];

export const DEMO_PROFILE_DATA = {
  memberName: "Lakshmi Majhi (Demo Profile)",
  memberRole: "Primary Forest Gatherer & SHG Coordinator",
  clusterCode: "SHG-OD-DEMO-042",
  villageCentre: "Phulbani Van Kendra (Demo)",
  forestRange: "Eastern Ghats Seasonal Zone (Demo)",
  activeProduce: ["Wild Forest Honey", "Tamarind", "Mahua"],
};

export const DEMO_SHG_DETAILS = {
  shgName: "Banadurga Mahila Van Dhan SHG (Demo)",
  registrationNote: "Fictional Sample Collective Record",
  activeCollectors: "18 Registered Gatherers (Demo)",
  aggregationHub: "Phulbani Block Collection Center (Demo)",
  seasonalFocus: "Non-Timber Forest Produce — Honey, Tamarind, Mahua & Sal Seeds",
  settlementCadence: "Direct lot-linked settlement post quality check",
};

export const DEMO_ORDERS_DATA: DemoOrderRecord[] = [
  {
    orderId: "ORD-DEMO-401",
    buyerLabel: "SAMAGNA Ethical Storefront Allocation",
    produce: "Wild Forest Honey",
    quantity: "60 kg",
    status: "Quality Checked (Demo)",
    date: "10 Dec 2026",
  },
  {
    orderId: "ORD-DEMO-389",
    buyerLabel: "Regional Processing Partner Batch",
    produce: "Tamarind",
    quantity: "240 kg",
    status: "Payment Processed (Demo)",
    date: "05 Dec 2026",
  },
  {
    orderId: "ORD-DEMO-395",
    buyerLabel: "Cooperative Bulk Dispatch",
    produce: "Sal Seeds",
    quantity: "180 kg",
    status: "Stored at Hub (Demo)",
    date: "08 Dec 2026",
  },
];
