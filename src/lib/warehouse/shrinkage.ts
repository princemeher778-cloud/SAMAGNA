export interface ShrinkageAnalysis {
  originalNetGrams: bigint;
  receivedNetGrams: bigint;
  varianceGrams: bigint;
  shrinkageBps: number;
  shrinkagePercent: number;
  allowableShrinkageGrams: bigint;
  unexplainedVarianceGrams: bigint;
  isDiscrepancyFlagged: boolean;
}

/**
 * Computes warehouse arrival shrinkage/variance against the original verified
 * batch net weight without modifying the original weight.
 * Flags a discrepancy if shrinkage exceeds `allowableShrinkageBps` (default 2% = 200 bps)
 * OR if received weight exceeds original verified weight.
 */
export function calculateShrinkageMetrics(
  originalNetGrams: bigint,
  receivedNetGrams: bigint,
  allowableShrinkageBps = 200,
): ShrinkageAnalysis {
  const varianceGrams = originalNetGrams - receivedNetGrams;
  const shrinkageBps =
    originalNetGrams > BigInt(0)
      ? Math.round((Number(varianceGrams) * 10000) / Number(originalNetGrams))
      : 0;
  const shrinkagePercent = Number((shrinkageBps / 100).toFixed(2));
  const allowableShrinkageGrams =
    (originalNetGrams * BigInt(allowableShrinkageBps)) / BigInt(10000);
  const unexplainedVarianceGrams =
    varianceGrams > allowableShrinkageGrams
      ? varianceGrams - allowableShrinkageGrams
      : BigInt(0);

  const isDiscrepancyFlagged =
    varianceGrams > allowableShrinkageGrams || receivedNetGrams > originalNetGrams;

  return {
    originalNetGrams,
    receivedNetGrams,
    varianceGrams,
    shrinkageBps,
    shrinkagePercent,
    allowableShrinkageGrams,
    unexplainedVarianceGrams,
    isDiscrepancyFlagged,
  };
}
