import { z } from "zod";

export const createPickupRequestSchema = z.object({
  productId: z.string().uuid("Please select a valid produce item."),
  centreId: z.string().uuid("Please select a valid collection centre."),
  requestedQuantityKg: z
    .number()
    .positive("Quantity must be greater than zero.")
    .max(50000, "Quantity cannot exceed 50,000 kg in a single request."),
  preferredPickupDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Preferred pickup date must be YYYY-MM-DD."),
  preferredWindow: z.enum(["MORNING", "AFTERNOON", "ANYTIME"]).default("ANYTIME"),
  notes: z.string().trim().max(1000).optional(),
  photoStoragePath: z.string().trim().max(500).optional(),
  idempotencyKey: z
    .string()
    .trim()
    .min(8, "Idempotency key is required.")
    .max(128),
  onBehalfOfCollectorId: z.string().uuid().optional(),
});

export const cancelPickupRequestSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Please provide a short cancellation reason.")
    .max(500),
});

export const pickupTransitionSchema = z.object({
  action: z.enum([
    "ACKNOWLEDGE",
    "SCHEDULE",
    "ASSIGN_STAFF",
    "MARK_COLLECTED",
    "MARK_WEIGHMENT_PENDING",
  ]),
  scheduledFor: z.string().datetime().optional(),
  assignedStaffUserId: z.string().uuid().optional(),
  notes: z.string().trim().max(500).optional(),
});

export const recordWeighmentSchema = z.object({
  pickupRequestId: z.string().uuid().optional(),
  centreId: z.string().uuid("Collection centre is required."),
  collectorId: z.string().uuid("Collector is required."),
  productId: z.string().uuid("Produce product is required."),
  grossWeightGrams: z
    .number()
    .int("Gross weight must be integer grams.")
    .positive("Gross weight must be positive."),
  tareWeightGrams: z
    .number()
    .int("Tare weight must be integer grams.")
    .nonnegative("Tare weight cannot be negative."),
  bagCount: z.number().int().min(1).max(1000).default(1),
  preliminaryGrade: z
    .enum(["GRADE_A", "GRADE_B", "GRADE_C", "REJECTED"])
    .default("GRADE_A"),
  scaleDeviceRef: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(1000).optional(),
  createBatch: z.boolean().default(true),
  idempotencyKey: z
    .string()
    .trim()
    .min(8, "Idempotency key is required.")
    .max(128),
});
