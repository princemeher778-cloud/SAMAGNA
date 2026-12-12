import { AuthError } from "@/lib/auth/authorization";

export const PICKUP_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "ACKNOWLEDGED",
  "SCHEDULED",
  "PICKUP_ASSIGNED",
  "COLLECTED",
  "WEIGHMENT_PENDING",
  "ACCEPTED",
  "REJECTED",
  "CANCELLED",
] as const;

export type PickupStatus = (typeof PICKUP_STATUSES)[number];

const ALLOWED_TRANSITIONS: Record<PickupStatus, readonly PickupStatus[]> = {
  DRAFT: ["SUBMITTED", "CANCELLED"],
  SUBMITTED: ["ACKNOWLEDGED", "SCHEDULED", "CANCELLED"],
  ACKNOWLEDGED: ["SCHEDULED", "PICKUP_ASSIGNED", "CANCELLED"],
  SCHEDULED: ["PICKUP_ASSIGNED", "COLLECTED", "WEIGHMENT_PENDING", "CANCELLED"],
  PICKUP_ASSIGNED: ["COLLECTED", "WEIGHMENT_PENDING", "CANCELLED"],
  COLLECTED: ["WEIGHMENT_PENDING", "ACCEPTED", "REJECTED"],
  WEIGHMENT_PENDING: ["ACCEPTED", "REJECTED"],
  ACCEPTED: [],
  REJECTED: [],
  CANCELLED: [],
};

export function canTransitionPickupStatus(
  from: string,
  to: PickupStatus,
): boolean {
  const allowed = ALLOWED_TRANSITIONS[from as PickupStatus];
  if (!allowed) return false;
  return allowed.includes(to);
}

export function assertValidPickupTransition(
  from: string,
  to: PickupStatus,
): void {
  if (!canTransitionPickupStatus(from, to)) {
    throw new AuthError(
      409,
      "FORBIDDEN",
      `Invalid pickup status transition from ${from} to ${to}.`,
    );
  }
}

export const CANCELLABLE_PICKUP_STATUSES: readonly PickupStatus[] = [
  "DRAFT",
  "SUBMITTED",
  "ACKNOWLEDGED",
  "SCHEDULED",
  "PICKUP_ASSIGNED",
];

/**
 * Validates digital scale gross/tare/net weight invariant in integer grams.
 * Net Weight = Gross Weight - Tare Weight (must be strictly positive).
 */
export function calculateAndValidateNetGrams(
  grossWeightGrams: number | bigint,
  tareWeightGrams: number | bigint,
): bigint {
  const gross = BigInt(grossWeightGrams);
  const tare = BigInt(tareWeightGrams);

  if (gross <= BigInt(0)) {
    throw new AuthError(400, "FORBIDDEN", "Gross weight must be greater than zero.");
  }
  if (tare < BigInt(0)) {
    throw new AuthError(400, "FORBIDDEN", "Tare weight cannot be negative.");
  }
  if (tare >= gross) {
    throw new AuthError(
      400,
      "FORBIDDEN",
      "Tare weight must be strictly less than gross weight.",
    );
  }

  return gross - tare;
}

/**
 * Deterministic integer-paise gross value calculation from net grams and per-kg paise rate.
 */
export function calculateGrossValuePaise(
  netWeightGrams: bigint,
  ratePerKgPaise: bigint,
): bigint {
  return (netWeightGrams * ratePerKgPaise) / BigInt(1000);
}
