import { z } from "zod";

export const exportQuerySchema = z.object({
  type: z
    .enum(["collections", "batches", "inventory", "audit_logs"])
    .default("batches"),
  format: z.enum(["json", "csv"]).default("json"),
});

export const createGrievanceSchema = z.object({
  categoryId: z.string().uuid("Please select a valid grievance category."),
  summary: z
    .string()
    .trim()
    .min(10, "Please describe the grievance in at least 10 characters.")
    .max(2000),
  districtId: z.string().uuid().optional(),
  subjectEntityType: z
    .enum(["COLLECTION", "BATCH", "ORDER", "GENERAL"])
    .default("GENERAL"),
  subjectEntityId: z.string().uuid().optional(),
  isConfidential: z.boolean().default(true),
});

export const grievanceActionSchema = z.object({
  action: z.enum(["ASSIGN", "VERIFY", "RESOLVE", "APPEAL"]),
  officerUserId: z.string().uuid().optional(),
  notes: z.string().trim().min(5, "Please provide action notes.").max(2000),
  resolutionType: z
    .enum(["CORRECTIVE_ACTION", "COMPENSATION", "DISMISSED", "ESCALATED"])
    .optional(),
  remedialActionRef: z.string().trim().max(120).optional(),
});

export const maitriyamQuerySchema = z.object({
  query: z
    .string()
    .trim()
    .min(2, "Please enter a question.")
    .max(500),
});
