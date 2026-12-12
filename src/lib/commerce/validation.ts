import { z } from "zod";

export const createListingSchema = z.object({
  inventoryId: z.string().uuid("Valid warehouse inventory ID is required."),
  title: z.string().trim().min(3, "Listing title is required.").max(200),
  saleChannel: z
    .enum(["SAMAGNA_MARKETPLACE", "INDEPENDENT_WAREHOUSE_ASSISTED"])
    .default("SAMAGNA_MARKETPLACE"),
  unitWeightGrams: z
    .number()
    .int("Unit weight must be integer grams.")
    .positive("Unit weight must be positive."),
  unitPricePaise: z
    .number()
    .int("Unit price must be integer paise.")
    .positive("Unit price must be positive."),
  availableUnits: z
    .number()
    .int("Available units must be a positive integer.")
    .positive("Available units must be at least 1."),
  minOrderUnits: z.number().int().min(1).default(1),
});

export const placeOrderSchema = z.object({
  listingId: z.string().uuid("Valid listing ID is required."),
  quantityUnits: z
    .number()
    .int("Order quantity must be a whole number of units.")
    .positive("Order quantity must be at least 1."),
  orderType: z.enum(["B2C_RETAIL", "B2B_BULK"]).default("B2C_RETAIL"),
  businessName: z.string().trim().max(200).optional(),
  rfqNotes: z.string().trim().max(1000).optional(),
  idempotencyKey: z.string().trim().min(8).max(128),
});

export const updateOrderStatusSchema = z.object({
  action: z.enum([
    "VERIFY_PAYMENT",
    "CONFIRM",
    "PACK",
    "DISPATCH",
    "DELIVER",
    "CANCEL",
  ]),
  paymentReference: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(500).optional(),
});
