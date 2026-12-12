# PICKUP_REQUEST_WORKFLOW.md — Phase 3A Collector-to-Collection Workflow

## 1. Entity Separation
- **`produce_pickup_requests` (`ProducePickupRequest`)**: Represents a collector's intent/availability for produce pickup. Creating a pickup request **never** creates a `ProduceBatch` or `ProduceCollection`.
- **`produce_collections` + `produce_collection_items` + `produce_weighment_records`**: Created only when physical produce arrives at a collection centre and is weighed by authorized `COLLECTION_MANAGER` staff.
- **`produce_batches` + `produce_batch_items`**: Created/linked after actual weighment, preserving `collectionItemId` lineage.

## 2. Controlled Status Lifecycle
Implemented in [pickup-state-machine.ts](file:///c:/Users/rudra/innovate%20odisha/SAMAGNA/src/lib/produce/pickup-state-machine.ts):

`DRAFT` → `SUBMITTED` → `ACKNOWLEDGED` → `SCHEDULED` → `PICKUP_ASSIGNED` → `COLLECTED` → `WEIGHMENT_PENDING` → `ACCEPTED` / `REJECTED`  
(`CANCELLED` allowed only from `DRAFT | SUBMITTED | ACKNOWLEDGED | SCHEDULED | PICKUP_ASSIGNED`).

## 3. Weighment & Receipt Invariants
- `netWeightGrams = grossWeightGrams - tareWeightGrams` (server-validated: `gross > 0`, `tare >= 0`, `tare < gross`).
- Original `requestedQuantityGrams` is preserved untouched.
- Receipt gross value (`grossValuePaise`) is computed deterministically in integer paise from `finance_procurement_prices` (`paymentStatus: "PENDING_FINANCE_VERIFICATION"` — never simulated as paid).
