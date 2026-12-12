import { z } from "zod";

export const createShipmentSchema = z
  .object({
    operatorId: z.string().uuid("Please select a logistics operator."),
    vehicleId: z.string().uuid("Please select a vehicle."),
    batchIds: z
      .array(z.string().uuid())
      .min(1, "Select at least one QC-passed batch for the shipment.")
      .max(25),
    destinationWarehouseId: z.string().uuid().optional(),
    destinationAddress: z.string().trim().max(300).optional(),
    sealTagRef: z
      .string()
      .trim()
      .min(2, "Seal tag reference is required.")
      .max(120),
    waybillNumber: z.string().trim().max(80).optional(),
    dispatchedGrossGrams: z.number().int().positive("Gross weight must be positive."),
  })
  .refine(
    (data) =>
      Boolean(data.destinationWarehouseId) ||
      (typeof data.destinationAddress === "string" &&
        data.destinationAddress.trim().length >= 5),
    {
      message: "Provide either a destination warehouse or destination address.",
      path: ["destinationWarehouseId"],
    },
  );

export const shipmentEventSchema = z.object({
  eventType: z.enum([
    "DISPATCHED",
    "IN_TRANSIT",
    "ARRIVED_AT_WAREHOUSE",
    "DELIVERED_DISCREPANCY",
    "CHECKPOINT",
  ]),
  locationLabel: z
    .string()
    .trim()
    .min(2, "Location label is required.")
    .max(200),
  notes: z.string().trim().max(1000).optional(),
  custodyTransfer: z
    .object({
      toUserId: z.string().uuid(),
      transferStage: z.enum([
        "CENTRE_TO_CARRIER",
        "CARRIER_TO_WAREHOUSE",
        "WAREHOUSE_TO_CARRIER",
        "CARRIER_TO_BUYER",
      ]),
      sealIntact: z.boolean().default(true),
      tarpaulinSecured: z.boolean().default(true),
    })
    .optional(),
});

const SHIPMENT_EVENT_TO_STATUS: Record<
  z.infer<typeof shipmentEventSchema>["eventType"],
  string | null
> = {
  DISPATCHED: "DISPATCHED",
  IN_TRANSIT: "IN_TRANSIT",
  ARRIVED_AT_WAREHOUSE: "DELIVERED",
  DELIVERED_DISCREPANCY: "DELIVERED_DISCREPANCY",
  CHECKPOINT: null,
};

const ALLOWED_SHIPMENT_TRANSITIONS: Record<string, string[]> = {
  CREATED: ["DISPATCHED"],
  DISPATCHED: ["IN_TRANSIT", "DELIVERED", "DELIVERED_DISCREPANCY"],
  IN_TRANSIT: ["IN_TRANSIT", "DELIVERED", "DELIVERED_DISCREPANCY"],
  DELIVERED: [],
  DELIVERED_DISCREPANCY: [],
  CANCELLED: [],
};

export function resolveNextShipmentStatus(
  currentStatus: string,
  eventType: z.infer<typeof shipmentEventSchema>["eventType"],
): { valid: boolean; nextStatus: string } {
  const target = SHIPMENT_EVENT_TO_STATUS[eventType];
  if (!target) {
    if (["DELIVERED", "DELIVERED_DISCREPANCY", "CANCELLED"].includes(currentStatus)) {
      return { valid: false, nextStatus: currentStatus };
    }
    return { valid: true, nextStatus: currentStatus };
  }
  const allowed = ALLOWED_SHIPMENT_TRANSITIONS[currentStatus] ?? [];
  if (!allowed.includes(target)) {
    return { valid: false, nextStatus: currentStatus };
  }
  return { valid: true, nextStatus: target };
}
