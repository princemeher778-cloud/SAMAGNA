import { z } from "zod";

export const createPayoutRequestSchema = z
  .object({
    entitlementId: z.string().uuid("Please select a valid entitlement."),
    payoutMethod: z
      .enum(["DBT_BANK", "AUTHORISED_ALT_CHANNEL"])
      .default("DBT_BANK"),
    officialAltAuthRef: z.string().trim().max(120).optional(),
    idempotencyKey: z
      .string()
      .trim()
      .min(8, "Idempotency key is required.")
      .max(128),
  })
  .refine(
    (data) =>
      data.payoutMethod === "DBT_BANK" ||
      (typeof data.officialAltAuthRef === "string" &&
        data.officialAltAuthRef.trim().length > 0),
    {
      message:
        "Official alternative authorisation reference is required for AUTHORISED_ALT_CHANNEL.",
      path: ["officialAltAuthRef"],
    },
  );

export const approvePayoutSchema = z
  .object({
    decision: z.enum(["APPROVED", "REJECTED"]),
    remarks: z.string().trim().max(1000).optional(),
  })
  .refine(
    (data) =>
      data.decision === "APPROVED" ||
      (typeof data.remarks === "string" && data.remarks.trim().length >= 5),
    {
      message: "Remarks (at least 5 characters) are required when rejecting a payout.",
      path: ["remarks"],
    },
  );

export const recordPaymentSchema = z.object({
  paymentRail: z
    .enum(["PFMS_DBT", "NEFT", "IMPS", "AUTHORISED_VOUCHER"])
    .default("PFMS_DBT"),
  externalUtrRef: z
    .string()
    .trim()
    .min(4, "A valid UTR / transaction reference (at least 4 characters) is required.")
    .max(120),
  idempotencyKey: z
    .string()
    .trim()
    .min(8, "Idempotency key is required.")
    .max(128),
});

export function computePayablePaise(
  netEntitlementPaise: number,
  approvedAdjustmentDeltasPaise: number[],
): number {
  const adjustmentSum = approvedAdjustmentDeltasPaise.reduce(
    (sum, delta) => sum + delta,
    0,
  );
  return Math.max(0, netEntitlementPaise + adjustmentSum);
}
