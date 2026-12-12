# PHASE_3_ARCHITECTURE.md — SAMAGNA Field-to-Warehouse Architecture

## 1. Phase 3A — Collector-to-Collection
- Persistent `ProducePickupRequest` (`0014_produce_pickup_requests`) decoupled from `ProduceBatch`.
- Server-controlled pickup lifecycle + digital scale weighment (`Net = Gross - Tare`) + integer-paise receipts.

## 2. Phase 3B — Offline Sync, Evidence & Traceability
- Dexie `SamagnaOfflineDB` (`syncQueue`, `cachedCatalogue`, `localAttachments`) + `POST /api/sync` with SHA-256 `payloadHash`, atomic pickup claim, and `ConflictDrawer` resolution.
- Private Supabase Storage photo evidence (`POST / GET /api/uploads/evidence`) with IDOR scope checks and 5-minute signed URLs.
- `ProduceBatchQrCode` issuance (`/api/batches/[id]/qr`), privacy-safe `/verify/[code]`, and `pdf-lib` receipts & tags.

## 3. Phase 3C — Warehouse & Supply Chain Inventory
- **Immutability:** `ProduceBatch.totalNetGrams` and `ProduceWeighmentRecord` are never overwritten on warehouse intake.
- **Shrinkage & Quarantine:** `calculateShrinkageMetrics()` computes `varianceGrams`, `shrinkagePercent`, and flags discrepancies (>2% or weight gain), setting `WarehouseInventory.status = 'QUARANTINED'` and requiring a `discrepancyReason`.
- **Ledger & Non-Negative Stock:** Every intake (`INWARD_RECEIPT`), transfer/dispatch (`DISPATCH`), and adjustment (`ADJUSTMENT`) appends a `WarehouseInventoryMovement` and an `AuditLog` entry inside `db.$transaction`, rejecting any operation that would reduce `onHandGrams` below `allocatedGrams + reservedGrams`.
- **Reconciliation:** `WarehouseStockReconciliation` records physical vs. book count without silently mutating stock.

## 4. Phase 3D — Commercial Ecosystem (B2C, B2B RFQ & Finance Verification)
- **Stock-Backed Listings:** `POST /api/commerce/listings` atomically allocates `WarehouseInventory` into `WarehouseStockAllocation` (`COMMERCIAL_MARKETPLACE`) + `MarketplaceListing` (`PUBLISHED`).
- **Oversell-Safe Orders:** `POST /api/commerce/orders` atomically decrements `MarketplaceListing.availableUnits`, creates `WarehouseStockReservation` (`HELD`), computes integer-paise totals server-side (`calculateOrderTotalsPaise`), and initializes `paymentStatus: "PENDING"`.
- **Finance & Fulfilment Separation:** `POST /api/commerce/orders/[id]/status` restricts `VERIFY_PAYMENT` to authorized finance/admin roles and blocks `DISPATCH` until `paymentStatus === "PAID"`. Cancellation atomically releases stock reservations.


## Phase 3E — Intelligence, Reporting, Grievances & Maitriyam

- **Operational & Audit Reporting (`src/lib/reports/` + `/api/reports/{summary,export}`):** Computes live PostgreSQL aggregates scoped by `actor.scopes` (districts, centres, warehouses). CSV exports enforce formula-injection escaping (`^[=+\-@\t\r]` prefixed with `'`) and log every export to `AuditLog`.
- **Grievance Redressal (`/api/grievances`, `/api/grievances/[id]/action`):** Enforces submitter-only visibility for non-officer roles, blocks submitter self-resolution and `SUPER_ADMIN` (`isTechAdminOnly`) resolution per `samagna_enforce_grievance_independence`, and supports `ASSIGN`, `VERIFY`, `RESOLVE`, and owner-only `APPEAL`.
- **Public Transparency (`/api/public/transparency` + `PublicTransparencyPortal.tsx`):** Exposes only sanitized aggregate counts and `DashboardPublicAggregateSnapshot` metadata with zero collector PII or payout data.
- **Maitriyam Assistant (`/api/assistant/maitriyam`):** Deterministic, zero-external-LLM intent router grounded in user-scoped Prisma queries and built-in SAMAGNA workflow help, with an explicit policy/MSP non-speculation guardrail.
