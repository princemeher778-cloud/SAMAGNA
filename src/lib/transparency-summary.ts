import { PUBLIC_TRANSPARENCY_SNAPSHOT } from "@/data/public-transparency";

export function computeTransparencySummary() {
  const rows = PUBLIC_TRANSPARENCY_SNAPSHOT.collections;
  const totalAggregatedKg = rows.reduce((s, r) => s + r.aggregatedQuantityKg, 0);
  const inspectedQuantityKg = rows.reduce((s, r) => s + r.inspectedQuantityKg, 0);
  const acceptedQuantityKg = rows.reduce((s, r) => s + r.acceptedQuantityKg, 0);
  const registeredCollectors = rows.reduce((s, r) => s + r.registeredCollectors, 0);
  const participatingShgs = rows.reduce((s, r) => s + r.participatingShgs, 0);
  const completedInspections = rows.reduce((s, r) => s + r.completedInspections, 0);
  const totalPayableInr = rows.reduce((s, r) => s + r.totalPayableInr, 0);
  const verifiedSettledInr = rows.reduce((s, r) => s + r.verifiedSettledInr, 0);

  const qualityPassRate =
    inspectedQuantityKg > 0
      ? Math.round((acceptedQuantityKg / inspectedQuantityKg) * 100)
      : 0;
  const settlementRate =
    totalPayableInr > 0
      ? Math.round((verifiedSettledInr / totalPayableInr) * 100)
      : 0;

  return {
    totalAggregatedKg,
    inspectedQuantityKg,
    acceptedQuantityKg,
    registeredCollectors,
    participatingShgs,
    completedInspections,
    verifiedSettledInr,
    qualityPassRate,
    settlementRate,
  };
}
