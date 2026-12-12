import type { UserRole } from "@/types/auth";

export interface RoleKpiCard {
  label: string;
  value: string;
  note: string;
}

export interface RoleTableSection {
  navId: string;
  heading: string;
  subheading: string;
  columns: string[];
  rows: string[][];
  calloutTitle?: string;
  calloutText?: string;
}

export interface RoleDashboardDataset {
  role: UserRole;
  landingSummaryTitle: string;
  landingSummaryText: string;
  kpis: RoleKpiCard[];
  sections: Record<string, RoleTableSection>;
}

export const ROLE_DASHBOARD_DATASETS: Record<UserRole, RoleDashboardDataset> = {
  SHG_OPERATOR: {
    role: "SHG_OPERATOR",
    landingSummaryTitle: "SHG Enterprise & Collective Command",
    landingSummaryText:
      "Track cluster inventory, buyer orders, sales realization, operator staff, and compliance summaries for your collective.",
    kpis: [
      { label: "Active Product SKUs", value: "12 SKUs", note: "Demo catalog items" },
      { label: "Cluster Stock On Hand", value: "1,840 kg", note: "Demo warehouse balance" },
      { label: "Open Buyer Orders", value: "9 Orders", note: "Demo fulfillment queue" },
      { label: "Net Collective Share", value: "₹1,42,800", note: "Illustrative demo earnings" },
    ],
    sections: {
      overview: {
        navId: "overview",
        heading: "Enterprise Overview",
        subheading: "Cross-functional snapshot across inventory, orders, and collective operations (Demo Data).",
        columns: ["Workstream", "Batch / Reference", "Current State", "Notes"],
        rows: [
          ["Value-Added Honey", "SHG-SKU-01", "Ready for Dispatch", "180 jars packed (Demo)"],
          ["Tamarind Block Processing", "SHG-LOT-204", "Drying & Grading", "310 kg under QA (Demo)"],
          ["Institutional Order #408", "ORD-SHG-408", "Packing Scheduled", "Awaiting pickup (Demo)"],
        ],
        calloutTitle: "Collective Governance Notice",
        calloutText: "All revenue splits and inventory counts shown here are illustrative demo figures prior to Supabase integration.",
      },
      products: {
        navId: "products",
        heading: "SHG Products",
        subheading: "Value-added forest produce SKUs managed by your collective (Demo Data).",
        columns: ["Product", "SKU", "Pack Size", "Listing Status"],
        rows: [
          ["Wild Forest Honey", "SMG-HNY-500", "500 g glass jar", "Active (Demo)"],
          ["De-seeded Tamarind Brick", "SMG-TMR-1K", "1 kg food-grade pack", "Active (Demo)"],
          ["Sun-Dried Mahua", "SMG-MHU-5K", "5 kg bulk pouch", "Seasonal Draft (Demo)"],
        ],
      },
      inventory: {
        navId: "inventory",
        heading: "Cluster Inventory",
        subheading: "Current lot quantities across village processing units (Demo Data).",
        columns: ["Lot Code", "Produce", "Available Qty", "Storage Location"],
        rows: [
          ["INV-SHG-101", "Wild Forest Honey", "240 kg", "Phulbani Bay A (Demo)"],
          ["INV-SHG-104", "Tamarind", "820 kg", "Phulbani Bay B (Demo)"],
          ["INV-SHG-109", "Sal Seeds", "780 kg", "Cluster Shed 2 (Demo)"],
        ],
      },
      orders: {
        navId: "orders",
        heading: "Incoming Orders",
        subheading: "Retail and cooperative orders assigned to your SHG (Demo Data).",
        columns: ["Order ID", "Buyer Channel", "Items", "Fulfillment Status"],
        rows: [
          ["ORD-D-408", "SAMAGNA Marketplace", "40 x Honey 500g", "Ready to Ship (Demo)"],
          ["ORD-D-412", "Regional Co-op Buyer", "150 kg Tamarind", "Confirmed (Demo)"],
          ["ORD-D-415", "Direct Bulk Inquiry", "100 kg Sal Seeds", "Pending Dispatch (Demo)"],
        ],
      },
      sales: {
        navId: "sales",
        heading: "Sales Ledger",
        subheading: "Completed sales dispatches across marketplace and bulk channels (Demo Data).",
        columns: ["Period", "Channel", "Units Sold", "Illustrative Value"],
        rows: [
          ["Week 1 Dec (Demo)", "Direct Marketplace", "110 packs", "₹46,200 (Demo)"],
          ["Week 2 Dec (Demo)", "Bulk Institutional", "420 kg", "₹96,600 (Demo)"],
        ],
      },
      earnings: {
        navId: "earnings",
        heading: "Earnings and Commissions",
        subheading: "Illustrative collective share, platform fee, and gatherer payout split (Demo Data).",
        columns: ["Settlement Batch", "Gross Demo Value", "Platform Fee (Demo)", "Net SHG Share"],
        rows: [
          ["SET-DEMO-09", "₹84,000", "₹4,200", "₹79,800 (Demo)"],
          ["SET-DEMO-12", "₹66,300", "₹3,300", "₹63,000 (Demo)"],
        ],
      },
      staff: {
        navId: "staff",
        heading: "Staff Management",
        subheading: "Authorized collective operators and field coordinators (Demo Data).",
        columns: ["Staff Member", "Assigned Function", "Center", "Status"],
        rows: [
          ["Suman Pradhan (Demo)", "Intake & Weighment", "Phulbani Hub", "Active (Demo)"],
          ["Kalyani Behera (Demo)", "Packaging Lead", "Phulbani Unit 1", "Active (Demo)"],
          ["Manoj Naik (Demo)", "Inventory Clerk", "Cluster Shed 2", "Active (Demo)"],
        ],
      },
      reports: {
        navId: "reports",
        heading: "Operational Reports",
        subheading: "Structured SHG reporting templates ready for backend export (Demo Data).",
        columns: ["Report Title", "Coverage", "Format", "Availability"],
        rows: [
          ["Monthly Collective Intake Summary", "Dec 2026 (Demo)", "PDF / CSV", "Preview Ready"],
          ["SHG Payout Reconciliation Sheet", "Q4 2026 (Demo)", "CSV", "Preview Ready"],
        ],
      },
    },
  },

  COLLECTOR: {
    role: "COLLECTOR",
    landingSummaryTitle: "Personal Forest Gatherer Workspace",
    landingSummaryText:
      "Review your collector profile, submitted produce lots, verified weighment slips, direct payment progress, and grievances.",
    kpis: [
      { label: "Submitted Lots", value: "6 Lots", note: "Demo seasonal count" },
      { label: "Verified Weight", value: "218 kg", note: "Demo weighment total" },
      { label: "Settled Payouts", value: "4 Batches", note: "Demo payment records" },
      { label: "Open Grievances", value: "1 Case", note: "Demo support ticket" },
    ],
    sections: {
      "profile-overview": {
        navId: "profile-overview",
        heading: "My Collector Profile",
        subheading: "Registered gatherer identity and seasonal forest zone assignment (Demo Data).",
        columns: ["Field", "Recorded Value"],
        rows: [
          ["Collector ID", "COL-DEMO-0184"],
          ["Assigned SHG", "Banadurga Mahila Van Dhan SHG (Demo)"],
          ["Primary Center", "Phulbani Van Kendra (Demo)"],
          ["Authorized Produce Types", "Wild Forest Honey, Tamarind, Mahua"],
        ],
      },
      "collection-records": {
        navId: "collection-records",
        heading: "Collection Records",
        subheading: "Your submitted forest harvest lots and verification states (Demo Data).",
        columns: ["Lot Code", "Produce", "Submitted Date", "Status"],
        rows: [
          ["LOT-D104", "Wild Forest Honey", "10 Dec 2026", "Approved (Demo)"],
          ["LOT-D109", "Sun-Dried Mahua", "11 Dec 2026", "Pending Verification (Demo)"],
          ["LOT-D095", "Tamarind", "02 Dec 2026", "Payment Processed (Demo)"],
        ],
      },
      "produce-history": {
        navId: "produce-history",
        heading: "Produce History",
        subheading: "Seasonal breakdown of produce gathered across forest cycles (Demo Data).",
        columns: ["Produce", "Season", "Total Qty", "Primary Grade"],
        rows: [
          ["Wild Forest Honey", "Winter 2026 (Demo)", "64 kg", "Pure Raw (Demo)"],
          ["Tamarind", "Late Autumn 2026 (Demo)", "110 kg", "Grade A (Demo)"],
          ["Mahua", "Post-Dry 2026 (Demo)", "44 kg", "Grade A (Demo)"],
        ],
      },
      "weighment-records": {
        navId: "weighment-records",
        heading: "Weighment Records",
        subheading: "Digital scale slips recorded at your village collection center (Demo Data).",
        columns: ["Slip ID", "Lot Code", "Gross / Net Weight", "Moisture Note"],
        rows: [
          ["WGT-904", "LOT-D104", "65.5 kg / 64.0 kg", "17.8% (Demo)"],
          ["WGT-881", "LOT-D095", "112.0 kg / 110.0 kg", "11.2% (Demo)"],
        ],
      },
      "payment-status": {
        navId: "payment-status",
        heading: "Payment Status",
        subheading: "Direct bank/SHG payout status linked to verified batches (Demo Data).",
        columns: ["Payout Ref", "Linked Lot", "Demo Amount", "Settlement Status"],
        rows: [
          ["PAY-D-512", "LOT-D095 (Tamarind)", "₹9,350 (Demo)", "Settled (Demo)"],
          ["PAY-D-528", "LOT-D104 (Honey)", "₹26,880 (Demo)", "Processing (Demo)"],
        ],
      },
      grievances: {
        navId: "grievances",
        heading: "My Grievances",
        subheading: "Track support cases or weighment discrepancy queries (Demo Data).",
        columns: ["Ticket ID", "Subject", "Assigned Officer", "Status"],
        rows: [
          ["GRV-D-021", "Tare weight adjustment query on LOT-D109", "Grievance Desk (Demo)", "Under Review (Demo)"],
        ],
        calloutTitle: "Grievance Submission Preview",
        calloutText: "Interactive grievance submission will write directly to Supabase once backend APIs are connected.",
      },
    },
  },

  COLLECTION_STAFF: {
    role: "COLLECTION_STAFF",
    landingSummaryTitle: "Village Intake & Weighment Operations",
    landingSummaryText:
      "Register forest gatherers, record daily produce intake, capture weighment parameters, and confirm settlement readiness.",
    kpis: [
      { label: "Registered Collectors", value: "48 Members", note: "Demo center roster" },
      { label: "Today's Intake Lots", value: "11 Lots", note: "Demo queue" },
      { label: "Weighed Volume", value: "540 kg", note: "Demo shift total" },
      { label: "Ready for Payout", value: "9 Lots", note: "Demo verified batches" },
    ],
    sections: {
      "collector-registration": {
        navId: "collector-registration",
        heading: "Collector Registration",
        subheading: "Village gatherers onboarded at your collection hub (Demo Data).",
        columns: ["Collector ID", "Name", "Village / Hamlet", "Verification"],
        rows: [
          ["COL-D-184", "Lakshmi Majhi (Demo)", "Kalinga Pada", "Verified (Demo)"],
          ["COL-D-192", "Rameshwar Patra (Demo)", "Salbani Hamlet", "Pending ID Check (Demo)"],
        ],
      },
      "collection-entry": {
        navId: "collection-entry",
        heading: "Collection Entry Queue",
        subheading: "Recent intake submissions awaiting QA handoff (Demo Data).",
        columns: ["Entry ID", "Collector", "Produce", "Intake Status"],
        rows: [
          ["ENT-D-301", "Savitri Munda (Demo)", "Mahua", "Logged at Desk (Demo)"],
          ["ENT-D-302", "Birsing Gond (Demo)", "Tamarind", "Sent to Weighment (Demo)"],
        ],
      },
      weighment: {
        navId: "weighment",
        heading: "Weighment Capture",
        subheading: "Scale measurements and initial visual moisture checks (Demo Data).",
        columns: ["Scale Slip", "Batch", "Net Weight", "Recorded By"],
        rows: [
          ["SCL-D-77", "ENT-D-302", "210.0 kg", "Staff Desk 1 (Demo)"],
          ["SCL-D-78", "ENT-D-301", "185.0 kg", "Staff Desk 1 (Demo)"],
        ],
      },
      "collection-history": {
        navId: "collection-history",
        heading: "Collection History",
        subheading: "Historical intake logs recorded at this cluster center (Demo Data).",
        columns: ["Date", "Total Lots", "Total Qty", "Cluster Lead"],
        rows: [
          ["10 Dec 2026", "14 Lots", "620 kg", "Phulbani Desk (Demo)"],
          ["09 Dec 2026", "10 Lots", "480 kg", "Phulbani Desk (Demo)"],
        ],
      },
      "payment-status": {
        navId: "payment-status",
        heading: "Payment Readiness",
        subheading: "Lots cleared by weighment and awaiting settlement release (Demo Data).",
        columns: ["Batch", "Collector", "Settlement Stage", "Estimated Demo Value"],
        rows: [
          ["LOT-D104", "Lakshmi Majhi (Demo)", "Cleared for Payout", "₹26,880 (Demo)"],
          ["LOT-D109", "Savitri Munda (Demo)", "Awaiting Verification", "₹11,470 (Demo)"],
        ],
      },
    },
  },

  QA_INSPECTOR: {
    role: "QA_INSPECTOR",
    landingSummaryTitle: "Quality Assurance & Grading Desk",
    landingSummaryText:
      "Inspect pending forest produce lots for moisture, purity, and grade classification, and isolate non-conforming stock.",
    kpis: [
      { label: "Pending Inspections", value: "5 Lots", note: "Demo QA queue" },
      { label: "Pass Rate (Demo)", value: "91%", note: "Illustrative batch ratio" },
      { label: "Rejected Stock", value: "42 kg", note: "Demo quarantine lots" },
      { label: "Certificates Issued", value: "16 Lots", note: "Demo cleared batches" },
    ],
    sections: {
      "pending-inspections": {
        navId: "pending-inspections",
        heading: "Pending Quality Inspections",
        subheading: "Incoming lots awaiting lab moisture and purity sign-off (Demo Data).",
        columns: ["Batch ID", "Produce", "Origin Hub", "Priority"],
        rows: [
          ["QA-D-204", "Wild Forest Honey", "Phulbani Hub (Demo)", "High (Demo)"],
          ["QA-D-209", "Sun-Dried Mahua", "Keonjhar Point (Demo)", "Standard (Demo)"],
        ],
      },
      "inspection-records": {
        navId: "inspection-records",
        heading: "Inspection Records",
        subheading: "Completed physical and laboratory grading assessments (Demo Data).",
        columns: ["Inspection ID", "Produce", "Moisture / Purity", "Assigned Grade"],
        rows: [
          ["INS-D-88", "Tamarind", "11.0% / Clean", "Grade A (Demo)"],
          ["INS-D-85", "Sal Seeds", "9.4% / 98%", "Standard (Demo)"],
        ],
      },
      "quality-status": {
        navId: "quality-status",
        heading: "Quality Status Summary",
        subheading: "Distribution of inspected batches by assigned quality tier (Demo Data).",
        columns: ["Quality Tier", "Lot Count", "Volume", "Disposition"],
        rows: [
          ["Grade A / Pure Raw", "12 Lots", "980 kg", "Approved for Marketplace (Demo)"],
          ["Grade B / Standard", "4 Lots", "255 kg", "Approved for Processing (Demo)"],
        ],
      },
      "rejected-stock": {
        navId: "rejected-stock",
        heading: "Rejected Stock",
        subheading: "Non-conforming batches held for re-drying or return (Demo Data).",
        columns: ["Lot ID", "Produce", "Reason", "Action Required"],
        rows: [
          ["REJ-D-14", "Mahua (42 kg)", "Excess moisture > 15% (Demo)", "Return for solar re-drying"],
        ],
      },
      reports: {
        navId: "reports",
        heading: "QA Compliance Reports",
        subheading: "Batch quality certificates prepared for audit sign-off (Demo Data).",
        columns: ["Certificate ID", "Linked Batch", "Status", "Generated Date"],
        rows: [
          ["CERT-QA-019", "SMG-DEMO-198", "Signed (Demo)", "09 Dec 2026"],
        ],
      },
    },
  },

  WAREHOUSE_MANAGER: {
    role: "WAREHOUSE_MANAGER",
    landingSummaryTitle: "Warehouse Storage & Inventory Control",
    landingSummaryText:
      "Track QA-cleared stock arriving at storage bays, monitor current balances, approve dispatches, and log storage conditions.",
    kpis: [
      { label: "Stock Received", value: "1,420 kg", note: "Demo monthly intake" },
      { label: "Current Inventory", value: "1,110 kg", note: "Demo active stock" },
      { label: "Dispatched Volume", value: "310 kg", note: "Demo outbound total" },
      { label: "Storage Bays Active", value: "4 / 6 Bays", note: "Demo facility usage" },
    ],
    sections: {
      "stock-received": {
        navId: "stock-received",
        heading: "Stock Received",
        subheading: "QA-approved lots checked into central storage bays (Demo Data).",
        columns: ["Receipt ID", "Batch", "Weight Received", "Assigned Bay"],
        rows: [
          ["GRN-D-51", "SMG-DEMO-204 (Honey)", "64 kg", "Climate Bay 1 (Demo)"],
          ["GRN-D-49", "SMG-DEMO-198 (Tamarind)", "310 kg", "Dry Bay 3 (Demo)"],
        ],
      },
      "current-inventory": {
        navId: "current-inventory",
        heading: "Current Inventory",
        subheading: "Live warehouse balances by produce type and lot code (Demo Data).",
        columns: ["Produce", "Active Lots", "On-Hand Qty", "Condition"],
        rows: [
          ["Tamarind", "3 Lots", "420 kg", "Dry / Sealed (Demo)"],
          ["Sal Seeds", "2 Lots", "350 kg", "Bagged (Demo)"],
          ["Wild Honey", "2 Lots", "150 kg", "Glass Bulk Drums (Demo)"],
        ],
      },
      "stock-dispatched": {
        navId: "stock-dispatched",
        heading: "Stock Dispatched",
        subheading: "Outbound stock releases handed over to logistics partners (Demo Data).",
        columns: ["Dispatch Note", "Destination", "Quantity", "Status"],
        rows: [
          ["DSP-D-112", "Bhubaneswar Fulfillment Hub", "180 kg", "In Transit (Demo)"],
          ["DSP-D-108", "Processing Partner Unit", "130 kg", "Delivered (Demo)"],
        ],
      },
      "warehouse-records": {
        navId: "warehouse-records",
        heading: "Warehouse Environment & Bin Logs",
        subheading: "Daily storage hygiene, humidity, and pest-control checks (Demo Data).",
        columns: ["Bay", "Temperature", "Humidity", "Inspection Status"],
        rows: [
          ["Climate Bay 1", "22°C (Demo)", "48%", "Compliant (Demo)"],
          ["Dry Bay 3", "25°C (Demo)", "44%", "Compliant (Demo)"],
        ],
      },
      reports: {
        navId: "reports",
        heading: "Warehouse Reports",
        subheading: "Inventory reconciliation and stock aging summaries (Demo Data).",
        columns: ["Report", "Period", "Variance", "Status"],
        rows: [
          ["Monthly Bay Reconciliation", "Dec 2026 (Demo)", "0.0% (Demo)", "Balanced"],
        ],
      },
    },
  },

  LOGISTICS_OFFICER: {
    role: "LOGISTICS_OFFICER",
    landingSummaryTitle: "Fleet Dispatch & Route Tracking",
    landingSummaryText:
      "Coordinate assigned pickup runs from forest cluster centers, track live transit milestones, and log delivery handovers.",
    kpis: [
      { label: "Assigned Runs", value: "4 Routes", note: "Demo active schedule" },
      { label: "Completed Pickups", value: "7 Stops", note: "Demo hub handovers" },
      { label: "In-Transit Loads", value: "2 Shipments", note: "Demo active cargo" },
      { label: "On-Time Rate", value: "100%", note: "Demo sample runs" },
    ],
    sections: {
      "assigned-transport": {
        navId: "assigned-transport",
        heading: "Assigned Transport Runs",
        subheading: "Scheduled vehicle assignments across forest clusters (Demo Data).",
        columns: ["Trip ID", "Route", "Cargo Summary", "Departure"],
        rows: [
          ["TRP-D-71", "Phulbani → Bhubaneswar Hub", "240 kg Tamarind & Honey", "12 Dec 2026 (Demo)"],
          ["TRP-D-74", "Keonjhar → Cuttack Depot", "185 kg Mahua", "13 Dec 2026 (Demo)"],
        ],
      },
      "pickup-records": {
        navId: "pickup-records",
        heading: "Pickup Records",
        subheading: "Signed collection center handover manifests (Demo Data).",
        columns: ["Manifest ID", "Pickup Point", "Seal Code", "Handover Time"],
        rows: [
          ["PKP-D-309", "Phulbani Van Kendra", "SEAL-8841", "09:30 AM (Demo)"],
        ],
      },
      "delivery-status": {
        navId: "delivery-status",
        heading: "Delivery Status",
        subheading: "Transit checkpoints and warehouse receiving confirmation (Demo Data).",
        columns: ["Trip ID", "Current Checkpoint", "ETA", "Status"],
        rows: [
          ["TRP-D-71", "Nayagarh Transit Check", "Today 17:30", "In Transit (Demo)"],
        ],
      },
      "transport-history": {
        navId: "transport-history",
        heading: "Transport History",
        subheading: "Completed deliveries with chain-of-custody verification (Demo Data).",
        columns: ["Trip ID", "Completed Date", "Cargo Weight", "Receiving Sign-off"],
        rows: [
          ["TRP-D-66", "08 Dec 2026", "310 kg", "Warehouse Manager Verified (Demo)"],
        ],
      },
    },
  },

  SELLER: {
    role: "SELLER",
    landingSummaryTitle: "Seller Catalog & Storefront Console",
    landingSummaryText:
      "Manage approved forest produce products, active marketplace listings, buyer orders, sales performance, and commission breakdowns.",
    kpis: [
      { label: "My Products", value: "8 SKUs", note: "Demo active items" },
      { label: "Live Listings", value: "6 Active", note: "Demo marketplace cards" },
      { label: "Pending Orders", value: "5 Orders", note: "Demo packing queue" },
      { label: "Net Seller Payout", value: "₹58,400", note: "Demo commission net" },
    ],
    sections: {
      "my-products": {
        navId: "my-products",
        heading: "My Products",
        subheading: "Origin-verified produce SKUs linked to your seller account (Demo Data).",
        columns: ["Product Name", "Batch Origin", "Unit Price", "Stock"],
        rows: [
          ["Raw Forest Honey (500g)", "Phulbani Cluster", "₹340 (Demo)", "48 units"],
          ["Organic Forest Tamarind (1kg)", "Similipal Cluster", "₹145 (Demo)", "90 units"],
        ],
      },
      listings: {
        navId: "listings",
        heading: "Marketplace Listings",
        subheading: "Visibility and QA badge status on the SAMAGNA storefront (Demo Data).",
        columns: ["Listing Title", "QA Seal", "Visibility", "Demo Price"],
        rows: [
          ["Raw Forest Honey — Winter Harvest", "Verified (Demo)", "Published", "₹340"],
          ["Sun-Cured Seedless Tamarind", "Verified (Demo)", "Published", "₹145"],
        ],
      },
      orders: {
        navId: "orders",
        heading: "Customer Orders",
        subheading: "Buyer orders awaiting packaging and courier handover (Demo Data).",
        columns: ["Order ID", "Items", "Destination", "Status"],
        rows: [
          ["MKT-D-901", "2 x Wild Honey", "Bhubaneswar", "Ready to Pack (Demo)"],
          ["MKT-D-904", "5 x Forest Tamarind", "Cuttack", "Shipped (Demo)"],
        ],
      },
      sales: {
        navId: "sales",
        heading: "Sales Analytics",
        subheading: "Summary of fulfilled storefront transactions (Demo Data).",
        columns: ["Product", "Units Sold", "Gross Demo Sales", "Return Rate"],
        rows: [
          ["Raw Forest Honey (500g)", "120 jars", "₹40,800 (Demo)", "0%"],
          ["Forest Tamarind (1kg)", "140 packs", "₹20,300 (Demo)", "0%"],
        ],
      },
      "commission-details": {
        navId: "commission-details",
        heading: "Commission Details",
        subheading: "Transparent platform fee and net realization per settlement (Demo Data).",
        columns: ["Settlement", "Gross Sales", "Platform Fee (5% Demo)", "Net Payout"],
        rows: [
          ["STL-D-04", "₹61,100", "₹3,055", "₹58,045 (Demo)"],
        ],
      },
    },
  },

  BUYER: {
    role: "BUYER",
    landingSummaryTitle: "Buyer Marketplace & Provenance Orders",
    landingSummaryText:
      "Browse authentic community-harvested forest produce, manage your demo cart, track active deliveries, and inspect batch origin.",
    kpis: [
      { label: "Verified Products", value: "10 Items", note: "Demo catalog" },
      { label: "Active Cart", value: "Interactive", note: "Client-only demo cart" },
      { label: "Open Orders", value: "2 Orders", note: "Demo tracking" },
      { label: "Past Purchases", value: "4 Orders", note: "Demo history" },
    ],
    sections: {
      marketplace: {
        navId: "marketplace",
        heading: "SAMAGNA Ethical Marketplace",
        subheading: "Direct-from-forest produce with verified SHG provenance (Demo Data).",
        columns: ["Produce", "Origin Collective", "Pack Size", "Demo Price"],
        rows: [
          ["Wild Forest Honey", "Banadurga Mahila SHG (Demo)", "500 g", "₹340 (Demo)"],
          ["Natural Forest Tamarind", "Kalinga Forest Collective (Demo)", "1 kg", "₹145 (Demo)"],
          ["Wild Turmeric Powder", "Kandhamal Herb Group (Demo)", "250 g", "₹160 (Demo)"],
        ],
      },
      "browse-products": {
        navId: "browse-products",
        heading: "Browse Forest Produce Catalog",
        subheading: "Filterable sample catalog items ready for future checkout integration (Demo Data).",
        columns: ["Category", "Product", "Batch Code", "Price"],
        rows: [
          ["Honey & Nectar", "Raw Multi-Floral Honey", "SMG-DEMO-204", "₹340 (Demo)"],
          ["Forest Spices", "Sun-Cured Tamarind", "SMG-DEMO-198", "₹145 (Demo)"],
          ["Natural Resins", "Pure Sticklac Grade A", "SMG-DEMO-215", "₹410 (Demo)"],
        ],
      },
      cart: {
        navId: "cart",
        heading: "Shopping Cart (Demo Preview)",
        subheading: "Interactive demo cart rendered below—checkout disabled until payment backend is connected.",
        columns: ["Item", "Qty", "Unit Demo Price", "Subtotal"],
        rows: [
          ["Wild Forest Honey (500g)", "1", "₹340", "₹340 (Demo)"],
          ["Natural Forest Tamarind (1kg)", "2", "₹145", "₹290 (Demo)"],
        ],
      },
      orders: {
        navId: "orders",
        heading: "Active Orders",
        subheading: "Orders currently moving through warehouse and courier dispatch (Demo Data).",
        columns: ["Order ID", "Items", "Expected Delivery", "Status"],
        rows: [
          ["BUY-D-310", "Wild Honey (500g) x 2", "14 Dec 2026 (Demo)", "Dispatched"],
        ],
      },
      "purchase-history": {
        navId: "purchase-history",
        heading: "Purchase History",
        subheading: "Delivered orders with origin traceability certificates (Demo Data).",
        columns: ["Order ID", "Date", "Total Paid (Demo)", "Traceability"],
        rows: [
          ["BUY-D-288", "28 Nov 2026", "₹680 (Demo)", "Lot SMG-DEMO-180 Verified"],
          ["BUY-D-274", "15 Nov 2026", "₹435 (Demo)", "Lot SMG-DEMO-164 Verified"],
        ],
      },
    },
  },

  AUDITOR: {
    role: "AUDITOR",
    landingSummaryTitle: "Independent Audit & Anomaly Console",
    landingSummaryText:
      "Inspect sampled batch trails, verify collector settlement transactions, review compliance filings, and triage AI-flagged alerts.",
    kpis: [
      { label: "Audited Batches", value: "24 Lots", note: "Demo audit sample" },
      { label: "Flagged Alerts", value: "2 Alerts", note: "Demo AI variance checks" },
      { label: "Verified Payouts", value: "100% Matched", note: "Demo ledger check" },
      { label: "Audit Reports", value: "3 Filed", note: "Demo periodic briefs" },
    ],
    sections: {
      "audit-records": {
        navId: "audit-records",
        heading: "Audit Records",
        subheading: "End-to-end provenance verification logs across cluster stages (Demo Data).",
        columns: ["Audit ID", "Target Batch", "Scope", "Outcome"],
        rows: [
          ["AUD-D-701", "SMG-DEMO-204", "Weight + QA Consistency", "Passed (Demo)"],
          ["AUD-D-704", "SMG-DEMO-211", "Intake Timestamp Variance", "Flagged for Review (Demo)"],
        ],
      },
      "transaction-history": {
        navId: "transaction-history",
        heading: "Transaction History",
        subheading: "Settlement and batch transfer records audited for integrity (Demo Data).",
        columns: ["Txn Ref", "Type", "Linked Batch", "Verification"],
        rows: [
          ["TXN-D-991", "Collector Payout", "SMG-DEMO-198", "Matched (Demo)"],
          ["TXN-D-994", "SHG Commission Split", "ORD-D-408", "Matched (Demo)"],
        ],
      },
      "compliance-reports": {
        navId: "compliance-reports",
        heading: "Compliance Reports",
        subheading: "Audited governance statements ready for regulatory review (Demo Data).",
        columns: ["Report Code", "Cycle", "Auditor Sign-Off", "Status"],
        rows: [
          ["RPT-AUD-2026-11", "Nov 2026", "Verified (Demo)", "Archived"],
        ],
      },
      alerts: {
        navId: "alerts",
        heading: "AI Anomaly & Audit Alerts",
        subheading: "Automated exceptions requiring independent auditor inspection (Demo Data).",
        columns: ["Alert ID", "Signal", "Severity", "Disposition"],
        rows: [
          ["ALT-D-19", "Moisture delta > 3% between intake and hub", "Medium (Demo)", "Open"],
          ["ALT-D-22", "Duplicate lot tag scanned at center", "Low (Demo)", "Resolved (Demo)"],
        ],
      },
    },
  },

  COMPLIANCE_OFFICER: {
    role: "COMPLIANCE_OFFICER",
    landingSummaryTitle: "Compliance & Role Verification Governance",
    landingSummaryText:
      "Evaluate onboarding role requests, audit SHG documentation, resolve compliance review queues, and issue governance reports.",
    kpis: [
      { label: "Open Compliance Cases", value: "6 Cases", note: "Demo queue" },
      { label: "Pending Role Reviews", value: "4 Requests", note: "Demo onboarding queue" },
      { label: "Verified Collectives", value: "14 SHGs", note: "Demo registry" },
      { label: "Policy Adherence", value: "96%", note: "Demo benchmark" },
    ],
    sections: {
      "compliance-cases": {
        navId: "compliance-cases",
        heading: "Compliance Cases",
        subheading: "Active ecological harvesting and operational compliance investigations (Demo Data).",
        columns: ["Case ID", "Cluster", "Policy Area", "Status"],
        rows: [
          ["CMP-D-301", "Keonjhar Cluster (Demo)", "Seasonal Harvest Window", "Under Review (Demo)"],
          ["CMP-D-305", "Phulbani Unit (Demo)", "Food-Grade Packaging Seal", "Cleared (Demo)"],
        ],
      },
      "verification-records": {
        navId: "verification-records",
        heading: "Verification Records",
        subheading: "Recent community and role credentialing decisions (Demo Data).",
        columns: ["Request ID", "Requested Role", "Community", "Decision"],
        rows: [
          ["REQ-D-44", "QA_INSPECTOR", "Collection & Procurement", "Approved (Demo)"],
          ["REQ-D-47", "AUDITOR", "Collection & Procurement", "Additional Info Required (Demo)"],
        ],
      },
      "review-queue": {
        navId: "review-queue",
        heading: "Review Queue",
        subheading: "Pending role approvals and escalated documentation checks (Demo Data).",
        columns: ["Queue Item", "Applicant", "Requested Access", "Action"],
        rows: [
          ["Q-01", "Demo Applicant A", "WAREHOUSE_MANAGER", "Verify Hub Letter (Demo)"],
          ["Q-02", "Demo Applicant B", "SHG_OPERATOR", "Pending Sign-Off (Demo)"],
        ],
      },
      reports: {
        navId: "reports",
        heading: "Compliance Reports",
        subheading: "Governance and verification summaries for administrative oversight (Demo Data).",
        columns: ["Report", "Period", "Prepared By", "State"],
        rows: [
          ["Role Access Audit Log", "Dec 2026 (Demo)", "Compliance Desk", "Ready"],
        ],
      },
    },
  },

  CENTRAL_MONITOR: {
    role: "CENTRAL_MONITOR",
    landingSummaryTitle: "Central Ecosystem Control Tower",
    landingSummaryText:
      "Monitor end-to-end supply chain velocity, regional collection aggregates, warehouse stock movement, and ecosystem alerts.",
    kpis: [
      { label: "Active Clusters", value: "5 Clusters", note: "Demo network" },
      { label: "Aggregated Intake", value: "3,840 kg", note: "Demo regional total" },
      { label: "In-Transit Stock", value: "425 kg", note: "Demo inter-hub flow" },
      { label: "Operational Alerts", value: "3 Flags", note: "Demo SLA watchlist" },
    ],
    sections: {
      "supply-chain-overview": {
        navId: "supply-chain-overview",
        heading: "Supply Chain Overview",
        subheading: "Cross-stage health from forest collection to marketplace availability (Demo Data).",
        columns: ["Stage", "Active Batches", "Throughput Note", "Health"],
        rows: [
          ["Collection & Intake", "18 Lots", "Normal seasonal flow", "Healthy (Demo)"],
          ["QA & Grading", "5 Lots", "2 lots awaiting moisture test", "Watch (Demo)"],
          ["Warehouse & Dispatch", "9 Lots", "Bays within capacity", "Healthy (Demo)"],
        ],
      },
      "aggregated-collections": {
        navId: "aggregated-collections",
        heading: "Aggregated Collection Data",
        subheading: "Regional produce intake across participating clusters (Demo Data).",
        columns: ["Cluster", "Primary Produce", "Demo Volume", "Verification Ratio"],
        rows: [
          ["Phulbani Cluster (Demo)", "Honey & Tamarind", "1,420 kg", "87%"],
          ["Similipal Cluster (Demo)", "Sal Seeds & Lac", "1,310 kg", "92%"],
          ["Keonjhar Cluster (Demo)", "Mahua & Herbs", "1,110 kg", "84%"],
        ],
      },
      "stock-movement": {
        navId: "stock-movement",
        heading: "Stock Movement",
        subheading: "Inter-hub transport and fulfillment velocity across districts (Demo Data).",
        columns: ["Corridor", "Weekly Volume", "Avg Transit Time", "Status"],
        rows: [
          ["Phulbani → Bhubaneswar", "420 kg", "6.5 hrs (Demo)", "On Schedule"],
          ["Similipal → Cuttack", "310 kg", "5.0 hrs (Demo)", "On Schedule"],
        ],
      },
      "operational-alerts": {
        navId: "operational-alerts",
        heading: "Operational Alerts",
        subheading: "Bottlenecks, delayed pickups, or QA queue spikes (Demo Data).",
        columns: ["Alert Code", "Location", "Condition", "Severity"],
        rows: [
          ["OPS-ALT-08", "Keonjhar Center", "QA turnaround > 24h", "Medium (Demo)"],
          ["OPS-ALT-11", "Dry Bay 2", "Capacity at 85%", "Low (Demo)"],
        ],
      },
    },
  },

  GRIEVANCE_OFFICER: {
    role: "GRIEVANCE_OFFICER",
    landingSummaryTitle: "Grievance Redressal & Mediation Desk",
    landingSummaryText:
      "Review assigned collector and community grievances, document investigation notes, monitor SLA status, and maintain case history.",
    kpis: [
      { label: "Assigned Cases", value: "5 Open", note: "Demo active docket" },
      { label: "Under Investigation", value: "3 Cases", note: "Demo active review" },
      { label: "Resolved This Month", value: "11 Cases", note: "Demo closed tickets" },
      { label: "Avg Resolution SLA", value: "48 hrs", note: "Demo target window" },
    ],
    sections: {
      "assigned-grievances": {
        navId: "assigned-grievances",
        heading: "Assigned Grievances",
        subheading: "Open community and payment queries routed to your desk (Demo Data).",
        columns: ["Ticket ID", "Complainant Role", "Category", "Priority"],
        rows: [
          ["GRV-D-021", "Collector (Demo)", "Weighment Tare Query", "High (Demo)"],
          ["GRV-D-024", "SHG Member (Demo)", "Delayed Settlement Notice", "Medium (Demo)"],
        ],
      },
      "case-review": {
        navId: "case-review",
        heading: "Case Review",
        subheading: "Supporting intake slips and field coordinator statements (Demo Data).",
        columns: ["Ticket ID", "Evidence Attached", "Reviewer Note", "Next Action"],
        rows: [
          ["GRV-D-021", "Scale Slip WGT-905", "Recheck net container tare", "Schedule call with hub (Demo)"],
        ],
      },
      "resolution-status": {
        navId: "resolution-status",
        heading: "Resolution Status",
        subheading: "Live progress across open redressal stages (Demo Data).",
        columns: ["Ticket ID", "Current Stage", "Days Open", "Target Close"],
        rows: [
          ["GRV-D-021", "Hub Verification", "1 day", "14 Dec 2026 (Demo)"],
          ["GRV-D-024", "Finance Check", "2 days", "15 Dec 2026 (Demo)"],
        ],
      },
      "grievance-history": {
        navId: "grievance-history",
        heading: "Grievance History",
        subheading: "Closed cases and confirmed collector satisfaction logs (Demo Data).",
        columns: ["Ticket ID", "Category", "Resolution", "Closed Date"],
        rows: [
          ["GRV-D-012", "Price Reference Clarification", "Explained Grade A demo rate", "04 Dec 2026 (Demo)"],
        ],
      },
    },
  },

  COMMUNITY_REP: {
    role: "COMMUNITY_REP",
    landingSummaryTitle: "Community Representative Coordination Hub",
    landingSummaryText:
      "Support village gatherers, coordinate seasonal onboarding outreach, review cluster welfare reports, and escalate grievances.",
    kpis: [
      { label: "Cluster Villages", value: "9 Villages", note: "Demo coverage" },
      { label: "Active Collectors", value: "112 Members", note: "Demo roster" },
      { label: "Outreach Drives", value: "3 Planned", note: "Demo winter schedule" },
      { label: "Escalated Cases", value: "2 Open", note: "Demo grievance links" },
    ],
    sections: {
      "community-overview": {
        navId: "community-overview",
        heading: "Community Overview",
        subheading: "Participation and collection center readiness across represented villages (Demo Data).",
        columns: ["Village Cluster", "Active SHGs", "Center Status", "Notes"],
        rows: [
          ["Phulbani East (Demo)", "3 SHGs", "Operational", "Weekly intake Tue/Fri"],
          ["Salbani Valley (Demo)", "2 SHGs", "Operational", "Honey season active"],
        ],
      },
      "collector-outreach": {
        navId: "collector-outreach",
        heading: "Collector Outreach",
        subheading: "Awareness sessions on sustainable harvesting and digital intake slips (Demo Data).",
        columns: ["Session", "Topic", "Target Village", "Schedule"],
        rows: [
          ["OUT-D-11", "Non-destructive Honey Harvesting", "Salbani", "16 Dec 2026 (Demo)"],
        ],
      },
      "village-reports": {
        navId: "village-reports",
        heading: "Village Reports",
        subheading: "Cluster-level intake participation and welfare highlights (Demo Data).",
        columns: ["Report", "Cluster", "Coverage", "Status"],
        rows: [
          ["Monthly Community Feedback Brief", "Phulbani East", "Nov–Dec 2026", "Submitted (Demo)"],
        ],
      },
      "grievance-escalations": {
        navId: "grievance-escalations",
        heading: "Grievance Escalations",
        subheading: "Community concerns escalated to Grievance Officers (Demo Data).",
        columns: ["Escalation ID", "Issue Summary", "Routed To", "Status"],
        rows: [
          ["ESC-D-05", "Container calibration request at Salbani", "Grievance Officer (Demo)", "In Progress"],
        ],
      },
    },
  },
};
