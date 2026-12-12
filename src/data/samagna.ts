export type PortalIconKey =
  | "community"
  | "operations"
  | "ai-audit"
  | "transparency"
  | "marketplace";

export interface PortalInfo {
  id: string;
  name: string;
  href: string;
  audience: string;
  shortDescription: string;
  highlights: string[];
  icon: PortalIconKey;
  accentTone: "deep" | "leaf" | "cream";
}

export interface SupplyChainStage {
  step: string;
  title: string;
  actor: string;
  summary: string;
  artifact: string;
}

export interface MissionPillar {
  title: string;
  description: string;
  badge: string;
}

export interface NavItem {
  label: string;
  href: string;
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Our Mission", href: "/#mission" },
  { label: "Supply Chain", href: "/#supply-chain" },
  { label: "Portals", href: "/#portals" },
];

export const MISSION_PILLARS: MissionPillar[] = [
  {
    badge: "Livelihood Equity",
    title: "Dignified Value for Forest Collectors",
    description:
      "Equip primary gatherers and self-help collectives with transparent digital lot records, fair price discovery, and timely settlement visibility.",
  },
  {
    badge: "Ecological Care",
    title: "Regenerative Forest Stewardship",
    description:
      "Promote seasonal, non-destructive harvesting of non-timber forest produce so forest biodiversity and community livelihoods thrive together.",
  },
  {
    badge: "Verifiable Integrity",
    title: "End-to-End Batch Provenance",
    description:
      "Capture structured origin metadata, grading logs, and quality audit trails from forest floor collection points through final packaging.",
  },
  {
    badge: "Direct Access",
    title: "Connected Ethical Markets",
    description:
      "Bridge rural forest cooperatives directly with conscious consumers and institutional buyers without opaque multi-tier intermediaries.",
  },
];

export const SUPPLY_CHAIN_STAGES: SupplyChainStage[] = [
  {
    step: "01",
    title: "Sustainable Forest Collection",
    actor: "Forest Gatherers & Collectives",
    summary:
      "Registered community members harvest seasonal forest produce using ecologically mindful collection practices.",
    artifact: "Collector & Forest Zone Origin Tag",
  },
  {
    step: "02",
    title: "Village Aggregation & Intake",
    actor: "Community Collection Centers",
    summary:
      "Produce lots are weighed, visually inspected, and logged into standardized digital intake batches at the local center.",
    artifact: "Batch Intake Receipt & Weight Record",
  },
  {
    step: "03",
    title: "Processing & Hygienic Grading",
    actor: "Operations & Processing Units",
    summary:
      "Lots undergo cleaning, drying, moisture verification, sorting, and food-safe packaging under tracked operational workflows.",
    artifact: "Processing & Packaging Lot Log",
  },
  {
    step: "04",
    title: "AI Audit & Administrative Review",
    actor: "AI Verification & Governance",
    summary:
      "Automated anomaly detection and quality consistency checks assist administrators in certifying compliance before dispatch.",
    artifact: "Audit Clearance & Compliance Seal",
  },
  {
    step: "05",
    title: "Public Ledger & Ethical Market",
    actor: "Public Citizens & Buyers",
    summary:
      "Verified batches are published for public provenance inspection and listed directly on the SAMAGNA marketplace.",
    artifact: "Public Traceability Card & Store Listing",
  },
];

export const FOREST_PRODUCE_EXAMPLES: string[] = [
  "Wild Forest Honey",
  "Sun-Dried Mahua",
  "Natural Forest Tamarind",
  "Sal Seeds & Resin",
  "Wild Turmeric & Herbs",
  "Myrobalan & Amla",
];

export const SAMAGNA_PORTALS: PortalInfo[] = [
  {
    id: "community",
    name: "Community Portal",
    href: "/community",
    audience: "Gatherers, SHGs & Village Centers",
    shortDescription:
      "Digital workspace for forest collector groups to log harvests, review lot intake records, and track community settlements.",
    highlights: [
      "Harvest & lot intake registration",
      "Collector group & SHG batch tracking",
      "Transparent payout & price reference",
    ],
    icon: "community",
    accentTone: "leaf",
  },
  {
    id: "operations",
    name: "Operations Portal",
    href: "/operations",
    audience: "Aggregation Hubs & Logistics Teams",
    shortDescription:
      "Operational command center for grading, moisture checks, inventory movement, processing stages, and batch dispatch.",
    highlights: [
      "Batch grading & quality parameter entry",
      "Processing & packaging stage workflows",
      "Warehouse inventory & dispatch routing",
    ],
    icon: "operations",
    accentTone: "deep",
  },
  {
    id: "ai-audit",
    name: "AI Audit & Administration Portal",
    href: "/ai-audit",
    audience: "Auditors, Quality Leads & Admins",
    shortDescription:
      "Governance and AI-assisted verification environment for anomaly detection, batch certification, and platform oversight.",
    highlights: [
      "AI-assisted batch quality & anomaly review",
      "Compliance approval & exception handling",
      "Role governance & policy administration",
    ],
    icon: "ai-audit",
    accentTone: "deep",
  },
  {
    id: "transparency",
    name: "Public Transparency Dashboard",
    href: "/transparency",
    audience: "Citizens, Researchers & Regulators",
    shortDescription:
      "Open-access provenance portal allowing anyone to inspect supply-chain lineage, ecological zones, and audit integrity.",
    highlights: [
      "Public batch provenance lookup",
      "Supply-chain stage verification history",
      "Open ecological & fairness disclosures",
    ],
    icon: "transparency",
    accentTone: "cream",
  },
  {
    id: "marketplace",
    name: "E-commerce Marketplace",
    href: "/marketplace",
    audience: "Conscious Consumers & Bulk Buyers",
    shortDescription:
      "Direct-from-forest storefront offering authenticated, community-harvested forest produce with full origin visibility.",
    highlights: [
      "Curated verified forest produce catalog",
      "Origin-linked product detail pages",
      "Direct support for forest collectives",
    ],
    icon: "marketplace",
    accentTone: "leaf",
  },
];
