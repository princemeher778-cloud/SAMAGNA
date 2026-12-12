import type {
  AuditComplianceSummary,
  CollectionTransparencyRecord,
  PriceTransparencyRecord,
  PublicReportSpec,
  SupplyChainStageKey,
} from "@/types/public-transparency";

function csvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildPublicReportCsv(
  reportId: PublicReportSpec["id"],
  collections: CollectionTransparencyRecord[],
  prices: PriceTransparencyRecord[],
  audits: AuditComplianceSummary[],
  stages: SupplyChainStageKey[],
): string {
  const headerBanner = [
    "# SAMAGNA PUBLIC TRANSPARENCY PORTAL - DEMO DATA ONLY",
    "# Note: Illustrative sample figures for frontend verification; not connected to live backend or statutory MSP data.",
  ];

  let bodyRows: string[][] = [];

  if (reportId === "district-collection") {
    bodyRows = [
      [
        "District",
        "Produce Category",
        "Reporting Period",
        "Aggregated Quantity (kg)",
        "Active Centres",
        "Data Tag",
      ],
      ...collections.map((r) => [
        r.district,
        r.produceCategory,
        r.reportingPeriod,
        String(r.aggregatedQuantityKg),
        String(r.activeCentres),
        "DEMO DATA",
      ]),
    ];
  } else if (reportId === "produce-summary") {
    bodyRows = [
      [
        "Produce Category",
        "District",
        "Collected (kg)",
        "Inspected (kg)",
        "Accepted (kg)",
        "Rejected (kg)",
        "Data Tag",
      ],
      ...collections.map((r) => [
        r.produceCategory,
        r.district,
        String(r.aggregatedQuantityKg),
        String(r.inspectedQuantityKg),
        String(r.acceptedQuantityKg),
        String(r.rejectedQuantityKg),
        "DEMO DATA",
      ]),
    ];
  } else if (reportId === "shg-participation") {
    bodyRows = [
      [
        "District",
        "Reporting Period",
        "Participating SHGs (Aggregated)",
        "Active Centres",
        "Registered Collectors (Aggregated)",
        "Data Tag",
      ],
      ...collections.map((r) => [
        r.district,
        r.reportingPeriod,
        String(r.participatingShgs),
        String(r.activeCentres),
        String(r.registeredCollectors),
        "DEMO DATA",
      ]),
    ];
  } else if (reportId === "supply-chain") {
    bodyRows = [
      ["Supply Chain Stage", "Aggregated Volume (kg)", "Data Tag"],
      ...stages.map((stage) => [
        stage,
        String(
          collections.reduce(
            (sum, item) => sum + (item.stageQuantitiesKg[stage] ?? 0),
            0,
          ),
        ),
        "DEMO DATA",
      ]),
    ];
  } else if (reportId === "price-transparency") {
    bodyRows = [
      [
        "Produce Name",
        "Indicative Market Price",
        "Unit",
        "MSP Reference Status",
        "Last Updated",
        "Data Source",
      ],
      ...prices.map((p) => [
        p.produceName,
        p.indicativeMarketPrice,
        p.unit,
        p.mspReferenceStatus,
        p.lastUpdatedDate,
        p.dataSource,
      ]),
    ];
  } else {
    bodyRows = [
      [
        "District",
        "Produce Category",
        "Period",
        "Collected (kg)",
        "Payable (INR Demo)",
        "Verified Settled (INR Demo)",
        "Audit Summaries Count",
        "Data Tag",
      ],
      ...collections.map((r) => [
        r.district,
        r.produceCategory,
        r.reportingPeriod,
        String(r.aggregatedQuantityKg),
        String(r.totalPayableInr),
        String(r.verifiedSettledInr),
        String(audits.filter((a) => a.district === r.district).length),
        "DEMO DATA",
      ]),
    ];
  }

  return [
    ...headerBanner,
    ...bodyRows.map((row) => row.map(csvCell).join(",")),
  ].join("\n");
}
