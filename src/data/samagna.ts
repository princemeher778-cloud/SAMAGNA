import type { ProduceVisualKey } from "@/components/illustrations/ProducePlate";
import type { SamagnaIllustrationName } from "@/components/illustrations/SamagnaIllustrations";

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
  illustration: SamagnaIllustrationName;
  ctaLabel: string;
  accentTone: "deep" | "leaf" | "cream";
}

export interface HowItWorksStep {
  step: string;
  title: string;
  illustration: SamagnaIllustrationName;
  description: string;
  detail: string;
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

export interface MarketplaceProductItem {
  id: string;
  name: string;
  localName: string;
  category: string;
  originDistrict: string;
  shgSource: string;
  grade: string;
  unitWeight: string;
  availableQuantity: string;
  priceLabel: string;
  availabilityStatus: "Available (Demo)" | "Limited Stock (Demo)";
  batchCode: string;
  visualKey: ProduceVisualKey;
  imageSrc: string;
  summary: string;
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "About", href: "/#about" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Our Portals", href: "/#portals" },
  { label: "Marketplace", href: "/marketplace" },
  { label: "Public Transparency", href: "/public-transparency" },
];

export const MISSION_PILLARS: MissionPillar[] = [
  {
    badge: "Fair Pay",
    title: "Better Income for Forest Collectors",
    description:
      "Collectors and Self-Help Groups get clear weight records, open market prices, and direct payment tracking.",
  },
  {
    badge: "Care for Forests",
    title: "Safe Seasonal Harvesting",
    description:
      "Communities follow seasonal forest practices so trees, plants, and local livelihoods stay healthy together.",
  },
  {
    badge: "Clear Records",
    title: "Track Every Product from Collection to Sale",
    description:
      "Each batch carries simple origin, weight, and quality check details from the village centre to the buyer.",
  },
  {
    badge: "Direct Buyers",
    title: "Reach Wider Markets Directly",
    description:
      "Verified forest produce connects straight to conscious buyers and institutions without hidden middlemen.",
  },
];

export const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  {
    step: "01",
    title: "Collect",
    illustration: "collection",
    description: "Record what your community collects.",
    detail:
      "Village collectors and Self-Help Groups weigh forest produce and save a simple collection record.",
  },
  {
    step: "02",
    title: "Check",
    illustration: "sorting",
    description: "Check the quality and weight.",
    detail:
      "Local centres sort, dry, and check moisture and grade so every batch meets buyer standards.",
  },
  {
    step: "03",
    title: "Track",
    illustration: "tracking",
    description: "Follow the product as it moves.",
    detail:
      "Each batch is tracked through storage, quality approval, and transport with clear status updates.",
  },
  {
    step: "04",
    title: "Sell",
    illustration: "marketplace",
    description: "Connect products with potential buyers.",
    detail:
      "Approved batches appear on the SAMAGNA Marketplace and Public Transparency portal.",
  },
];

export const SUPPLY_CHAIN_STAGES: SupplyChainStage[] = [
  {
    step: "01",
    title: "Forest Collection",
    actor: "Forest Gatherers & Collectives",
    summary:
      "Registered community members gather seasonal forest produce using safe, non-destructive methods.",
    artifact: "Collector & Forest Zone Tag",
  },
  {
    step: "02",
    title: "Village Weighing & Intake",
    actor: "Community Collection Centres",
    summary:
      "Produce is weighed, checked by hand, and saved as a numbered batch at the local centre.",
    artifact: "Weight Receipt & Batch Number",
  },
  {
    step: "03",
    title: "Sorting & Quality Checks",
    actor: "Processing & Grading Units",
    summary:
      "Produce is cleaned, dried, checked for moisture, sorted by grade, and packed safely.",
    artifact: "Sorting & Packaging Record",
  },
  {
    step: "04",
    title: "AI-Powered Quality Checks & Approval",
    actor: "Quality Reviewers & Admins",
    summary:
      "Automated checks flag unusual weights or quality issues so reviewers can approve safe batches.",
    artifact: "Quality Approval Seal",
  },
  {
    step: "05",
    title: "Open Records & Marketplace",
    actor: "Citizens & Buyers",
    summary:
      "Approved batches are shown on the Public Transparency page and listed on the SAMAGNA Marketplace.",
    artifact: "Public Origin Card & Product Listing",
  },
];

export const FOREST_PRODUCE_EXAMPLES: string[] = [
  "Wild Forest Honey",
  "Sun-Dried Mahua",
  "Natural Forest Tamarind",
  "Sal Seeds & Resin",
  "Harida & Bahada (Myrobalan)",
];

export const SAMAGNA_PORTALS: PortalInfo[] = [
  {
    id: "community",
    name: "Community Portal",
    href: "/community",
    audience: "Forest Collectors, SHGs & Village Centres",
    shortDescription:
      "Record new collections, check today's market prices, follow your produce, and view payment status.",
    highlights: [
      "Record new forest produce",
      "Check current market prices",
      "Track payments and batch status",
    ],
    icon: "community",
    illustration: "collection",
    ctaLabel: "Open Community Portal",
    accentTone: "leaf",
  },
  {
    id: "operations",
    name: "Sorting and Quality Checks",
    href: "/operations",
    audience: "Processing Centres, Warehouses & Transport Teams",
    shortDescription:
      "Log incoming produce, sort and grade batches, run quality checks, and manage product transport.",
    highlights: [
      "Receive and weigh incoming batches",
      "Record moisture and grade checks",
      "Manage warehouse stock and dispatch",
    ],
    icon: "operations",
    illustration: "sorting",
    ctaLabel: "Open Operations Portal",
    accentTone: "deep",
  },
  {
    id: "ai-audit",
    name: "Quality Review & Admin",
    href: "/ai-audit",
    audience: "Quality Reviewers, Auditors & Administrators",
    shortDescription:
      "Review flagged batches, approve community accounts, check reports, and resolve reported problems.",
    highlights: [
      "AI-powered quality check alerts",
      "Approve or request details on batches",
      "Manage users and reported problems",
    ],
    icon: "ai-audit",
    illustration: "verification",
    ctaLabel: "Open Review Portal",
    accentTone: "deep",
  },
  {
    id: "transparency",
    name: "Public Transparency",
    href: "/public-transparency",
    audience: "Citizens, Researchers & General Public",
    shortDescription:
      "See where forest products come from, how much passed quality checks, and how communities are paid.",
    highlights: [
      "Open data with no login required",
      "District and produce summaries",
      "Downloadable public reports",
    ],
    icon: "transparency",
    illustration: "tracking",
    ctaLabel: "View Public Data",
    accentTone: "cream",
  },
  {
    id: "marketplace",
    name: "Marketplace",
    href: "/marketplace",
    audience: "Household & Bulk Buyers",
    shortDescription:
      "Browse verified forest produce with clear origin, grade, weight, and price details.",
    highlights: [
      "Origin-linked forest produce",
      "Clear grade, weight, and price",
      "Send buyer enquiries directly",
    ],
    icon: "marketplace",
    illustration: "marketplace",
    ctaLabel: "Browse Marketplace",
    accentTone: "leaf",
  },
];

/**
 * Demonstration products grounded in existing SAMAGNA community & transparency datasets.
 */
export const MARKETPLACE_PREVIEW_PRODUCTS: MarketplaceProductItem[] = [
  {
    id: "wild-forest-honey",
    name: "Wild Forest Honey",
    localName: "Bana Mahu (Raw Multiflora)",
    category: "Wild Honey",
    originDistrict: "Kandhamal, Odisha",
    shgSource: "Banadurga Mahila SHG (Demo)",
    grade: "Grade A • Moisture < 19%",
    unitWeight: "500 g glass jar / 1 kg pack",
    availableQuantity: "64 kg (Demo)",
    priceLabel: "₹420 / kg (Demo Reference)",
    availabilityStatus: "Available (Demo)",
    batchCode: "SMG-DEMO-204",
    visualKey: "wild-forest-honey",
    imageSrc: "/images/forest-produce.jpg",
    summary:
      "Unheated forest honey collected sustainably from Kandhamal forest zones and filtered at the village centre.",
  },
  {
    id: "forest-tamarind",
    name: "Natural Forest Tamarind",
    localName: "Desi Tentuli (Seedless Pod)",
    category: "Tamarind",
    originDistrict: "Rayagada, Odisha",
    shgSource: "Kalinga Forest Collective (Demo)",
    grade: "Grade A • Clean Deseeded",
    unitWeight: "1 kg / 25 kg sack",
    availableQuantity: "310 kg (Demo)",
    priceLabel: "₹85 / kg (Demo Reference)",
    availabilityStatus: "Available (Demo)",
    batchCode: "SMG-DEMO-198",
    visualKey: "forest-tamarind",
    imageSrc: "/images/forest-produce.jpg",
    summary:
      "Sun-dried, deseeded forest tamarind pods sorted and packed by the Kalinga collective.",
  },
  {
    id: "sun-dried-mahua",
    name: "Sun-Dried Mahua Flowers",
    localName: "Mahula Phula",
    category: "Mahua",
    originDistrict: "Keonjhar, Odisha",
    shgSource: "Salbani Gatherers Unit (Demo)",
    grade: "Grade A • Clean Sun-Dried",
    unitWeight: "1 kg / 50 kg sack",
    availableQuantity: "420 kg (Demo)",
    priceLabel: "₹62 / kg (Demo Reference)",
    availabilityStatus: "Available (Demo)",
    batchCode: "SMG-DEMO-211",
    visualKey: "sun-dried-mahua",
    imageSrc: "/images/forest-produce.jpg",
    summary:
      "Naturally dried Mahua flowers gathered on clean mats and graded for food and cooperative buyers.",
  },
  {
    id: "sal-seeds",
    name: "Sal Seeds (Cleaned Kernel)",
    localName: "Sal Manji",
    category: "Sal Seeds",
    originDistrict: "Mayurbhanj, Odisha",
    shgSource: "Similipal SHG Cluster (Demo)",
    grade: "Grade A • Dry Kernel",
    unitWeight: "50 kg woven sack",
    availableQuantity: "485 kg (Demo)",
    priceLabel: "₹44 / kg (Demo Reference)",
    availabilityStatus: "Limited Stock (Demo)",
    batchCode: "SMG-DEMO-215",
    visualKey: "sal-seeds",
    imageSrc: "/images/forest-produce.jpg",
    summary:
      "Collected from Mayurbhanj forest floors, decorticated, dried, and checked for oil-seed quality.",
  },
];
