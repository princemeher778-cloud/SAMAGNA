import { z } from "zod";

export const warehouseIntakeSchema = z.object({
  batchId: z.string().uuid("Valid batch ID is required."),
  warehouseId: z.string().uuid("Valid warehouse ID is required."),
  receivedNetGrams: z
    .number()
    .int("Received net weight must be integer grams.")
    .positive("Received net weight must be positive."),
  receivedTareGrams: z
    .number()
    .int("Tare weight must be integer grams.")
    .nonnegative("Tare weight cannot be negative.")
    .default(0),
  receivedBags: z.number().int().min(1).max(5000).default(1),
  storageBayCode: z.string().trim().max(48).optional(),
  gradeCode: z.string().trim().max(32).default("GRADE_A"),
  conditionNotes: z.string().trim().max(1000).optional(),
  discrepancyReason: z.string().trim().max(500).optional(),
  idempotencyKey: z.string().trim().min(8).max(128),
});

export const warehouseTransferSchema = z.object({
  sourceInventoryId: z.string().uuid("Valid source inventory ID is required."),
  mode: z.enum(["TRANSFER", "DISPATCH"]).default("DISPATCH"),
  targetWarehouseId: z.string().uuid().optional(),
  dispatchedGrams: z
    .number()
    .int("Dispatched weight must be integer grams.")
    .positive("Dispatched weight must be positive."),
  notes: z.string().trim().max(500).optional(),
  idempotencyKey: z.string().trim().min(8).max(128),
});

export const warehouseAdjustmentSchema = z.object({
  inventoryId: z.string().uuid("Valid inventory ID is required."),
  adjustmentGrams: z
    .number()
    .int("Adjustment must be integer grams.")
    .refine((v) => v !== 0, "Adjustment cannot be zero."),
  reason: z
    .string()
    .trim()
    .min(5, "Please provide a clear reason (at least 5 characters).")
    .max(500),
  idempotencyKey: z.string().trim().min(8).max(128),
});

export const warehouseReconciliationSchema = z.object({
  inventoryId: z.string().uuid("Valid inventory ID is required."),
  physicalGrams: z
    .number()
    .int("Physical count must be integer grams.")
    .nonnegative("Physical count cannot be negative."),
  notes: z.string().trim().max(500).optional(),
});
