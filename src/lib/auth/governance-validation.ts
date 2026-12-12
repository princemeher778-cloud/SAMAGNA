import { z } from "zod";

export const SCOPE_TYPES = [
  "STATE",
  "DISTRICT",
  "BLOCK",
  "COMMUNITY",
  "COLLECTION_CENTRE",
  "WAREHOUSE",
  "SHG",
  "SELLER",
  "ORGANISATION",
] as const;

export const createRoleRequestSchema = z.object({
  requestedRole: z.string().trim().min(2, "Please select a valid role."),
  scopeType: z.enum(SCOPE_TYPES).default("COMMUNITY"),
  scopeEntityId: z.string().uuid("Invalid scope entity ID.").nullable().optional(),
  communityCategory: z.string().trim().max(64).optional(),
  organisationName: z.string().trim().max(200).optional(),
  justification: z
    .string()
    .trim()
    .min(10, "Please provide at least 10 characters explaining your community/role affiliation.")
    .max(1500, "Justification must be 1,500 characters or fewer."),
});

export const approveRoleRequestSchema = z.object({
  scopeType: z.enum(SCOPE_TYPES).optional(),
  scopeEntityId: z.string().uuid("Invalid scope entity ID.").nullable().optional(),
  reviewerNotes: z.string().trim().max(1000).optional(),
});

export const rejectRoleRequestSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .min(5, "Please provide a clear rejection reason (at least 5 characters).")
    .max(1000, "Rejection reason must be 1,000 characters or fewer."),
  reviewerNotes: z.string().trim().max(1000).optional(),
});

export const updateAccountStatusSchema = z.object({
  accountStatus: z.enum(["ACTIVE", "SUSPENDED", "DEACTIVATED"]),
  reason: z
    .string()
    .trim()
    .min(3, "Please provide a reason for this account status change.")
    .max(500),
});
