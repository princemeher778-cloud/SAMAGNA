export interface OrderLineInput {
  quantityUnits: number;
  unitPricePaise: bigint;
}

export interface OrderPricingSummary {
  subtotalPaise: bigint;
  shippingPaise: bigint;
  totalPaise: bigint;
}

/**
 * Computes deterministic integer-paise line total (no floating-point math).
 */
export function calculateLineTotalPaise(
  quantityUnits: number,
  unitPricePaise: bigint,
): bigint {
  return BigInt(quantityUnits) * unitPricePaise;
}

/**
 * Computes deterministic integer-paise order subtotal and grand total.
 * Satisfies `total_paise = subtotal_paise + shipping_paise`.
 */
export function calculateOrderTotalsPaise(
  lines: OrderLineInput[],
  shippingPaise = BigInt(0),
): OrderPricingSummary {
  let subtotalPaise = BigInt(0);
  for (const line of lines) {
    subtotalPaise += calculateLineTotalPaise(line.quantityUnits, line.unitPricePaise);
  }
  return {
    subtotalPaise,
    shippingPaise,
    totalPaise: subtotalPaise + shippingPaise,
  };
}

/**
 * Computes two-tier marketplace commission in integer paise using basis points.
 */
export function calculateCommissionPaise(
  subtotalPaise: bigint,
  warehouseServiceBps: number,
  marketplaceSellingBps: number,
): {
  warehouseFeePaise: bigint;
  marketplaceFeePaise: bigint;
  netSellerPaise: bigint;
} {
  const warehouseFeePaise =
    (subtotalPaise * BigInt(warehouseServiceBps)) / BigInt(10000);
  const marketplaceFeePaise =
    (subtotalPaise * BigInt(marketplaceSellingBps)) / BigInt(10000);
  return {
    warehouseFeePaise,
    marketplaceFeePaise,
    netSellerPaise: subtotalPaise - warehouseFeePaise - marketplaceFeePaise,
  };
}
