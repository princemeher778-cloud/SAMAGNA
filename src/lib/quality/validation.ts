import { z } from "zod";

export const createQualityInspectionSchema = z
  .object({
    batchId: z.string().uuid("Please select a valid batch."),
    standardId: z.string().uuid().optional(),
    inspectionStage: z
      .enum([
        "CENTRE_INTAKE",
        "PRE_DISPATCH",
        "WAREHOUSE_ARRIVAL",
        "PERIODIC_STORAGE",
      ])
      .default("CENTRE_INTAKE"),
    overallGrade: z.enum(["GRADE_A", "GRADE_B", "GRADE_C", "REJECT"]).default("GRADE_A"),
    moisturePercent: z
      .number()
      .min(0, "Moisture cannot be negative.")
      .max(100, "Moisture cannot exceed 100%."),
    instrumentRef: z.string().trim().max(100).optional(),
    foreignMatterPercent: z.number().min(0).max(100).optional(),
    decision: z.enum(["APPROVED", "QUARANTINED", "REJECTED"]),
    rejectionReason: z.string().trim().max(1000).optional(),
    notes: z.string().trim().max(2000).optional(),
  })
  .refine(
    (data) =>
      data.decision === "APPROVED" ||
      (typeof data.rejectionReason === "string" &&
        data.rejectionReason.trim().length >= 5),
    {
      message:
        "A rejection or quarantine reason (at least 5 characters) is required when not approving.",
      path: ["rejectionReason"],
    },
  );
