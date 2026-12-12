# DATABASE_MAP.md — SAMAGNA Schema & Migration Map (Phase 0)

**Source:** `prisma/schema.prisma` (101 models, 1,965 lines) & `prisma/migrations/0001`–`0012`.

---

## 1. Migration Sequence & Domain Breakdown

| Migration | Domain Prefix | Tables / Views Created | Key Constraints & Triggers |
| :--- | :--- | :--- | :--- |
| `0001` | Foundations | Extensions (`pgcrypto`, etc.), sequences, `samagna_set_updated_at()`, `samagna_next_ref_code()` | Auto-updating `updated_at` and sequential ref codes (`COLL-*`, `BATCH-*`, etc.) |
| `0002` | `iam_` (11 models) | `iam_users`, `iam_roles`, `iam_permissions`, `iam_role_permissions`, `iam_user_role_assignments`, `iam_user_assignment_scopes`, `iam_auth_accounts`, `iam_auth_sessions`, `iam_auth_verification_tokens`, `iam_user_notifications`, `iam_login_audit_events` | `iam_users.supabase_auth_uid` (or auth link), scoped assignments via `iam_user_assignment_scopes` |
| `0003` | `geo_` (6), `community_` (7) | `geo_districts`, `geo_blocks`, `geo_communities`, `geo_warehouses`, `geo_collection_centres`, `geo_organisations`, `geo_organisation_members`, `community_collectors`, `community_collector_profiles`, `community_shgs`, `community_shg_members`, `community_representatives`, `community_representative_authorisations`, `community_consent_records` | Community isolation hierarchy: District → Block → Community / Centre / Warehouse |
| `0004` | `produce_` (8) | `produce_categories`, `produce_products`, `produce_seasons`, `produce_collection_sessions`, `produce_collections`, `produce_collection_items`, `produce_weighment_records`, `produce_weighment_evidence` | `standard_unit = 'GRAMS'`, integer `BIGINT` grams, `produce_collections.idempotency_key` (`UNIQUE`) |
| `0005` | `produce_` (3), `quality_` (5) | `produce_batches`, `produce_batch_items`, `produce_batch_qr_codes`, `quality_standards`, `quality_inspections`, `quality_moisture_readings`, `quality_inspection_parameters`, `quality_inspection_evidence`, `quality_verification_decisions` | `produce_batch_items` preserves batch-to-collection-item lineage; `trg_produce_qr_immutable_binding` locks QR tokens; 1 active QR per batch |
| `0006` | `logistics_` (7), `warehouse_` (7) | `logistics_operators`, `logistics_vehicles`, `logistics_shipments`, `logistics_shipment_items`, `logistics_custody_transfers`, `logistics_transit_inspections`, `logistics_tracking_events`, `logistics_transport_evidence`, `warehouse_receipts`, `warehouse_inventory`, `warehouse_inventory_movements`, `warehouse_stock_allocations`, `warehouse_stock_reservations`, `warehouse_stock_adjustments`, `warehouse_dispatches`, `warehouse_stock_reconciliations` | Inventory tracks `on_hand_grams`, `allocated_grams`, `reserved_grams`, `available_grams` |
| `0007` | `finance_` (10) | `finance_procurement_programmes`, `finance_procurement_prices`, `finance_collector_entitlements`, `finance_entitlement_adjustments`, `finance_payout_requests`, `finance_payout_approvals`, `finance_payment_records`, `finance_payment_evidence`, `finance_ledger_accounts`, `finance_ledger_entries`, `finance_reconciliations`, `finance_refund_correction_records` | Integer `paise` currency columns; maker-checker (`finance_payout_requests` + `finance_payout_approvals` + `finance_payment_records`) |
| `0008` | `audit_` (7), `grievance_` (6) | `audit_logs`, `audit_ai_reports`, `audit_ai_findings`, `audit_ai_finding_evidence`, `audit_verification_tasks`, `audit_verification_decisions`, `audit_correction_requests`, `audit_correction_approvals`, `grievance_categories`, `grievance_cases`, `grievance_evidence`, `grievance_assignments`, `grievance_verifications`, `grievance_resolutions`, `grievance_appeals` | Append-only `audit_logs`; independent grievance resolution |
| `0009` | `marketplace_` (10) | `marketplace_sellers`, `marketplace_seller_verifications`, `marketplace_buyers`, `marketplace_listings`, `marketplace_listing_allocations`, `marketplace_orders`, `marketplace_order_items`, `marketplace_order_status_events`, `marketplace_commission_rules`, `marketplace_commission_records`, `marketplace_settlements`, `marketplace_settlement_items` | Listings linked to `marketplace_listing_allocations` (commercial warehouse stock) |
| `0010` | `dashboard_` (4) | `dashboard_configurations`, `dashboard_user_preferences`, `dashboard_filter_presets`, `dashboard_public_aggregate_snapshots` | `is_suppressed_small_group` k-anonymity flag on public snapshots |
| `0011` | Views & RLS | `v_supply_chain_batch_trace`, `v_warehouse_stock_summary`, `v_public_transparency_metrics`; RLS enabled on all `public` tables | `REVOKE ALL` from `anon, authenticated`; public `SELECT` only on 5 non-PII tables + `v_public_transparency_metrics` |
| `0012` | RBAC Seed | Seeds 15 `iam_roles`, 28 `iam_permissions`, and `iam_role_permissions` | Zero `iam_users` seeded; adds `registration_mode` to `iam_roles` |

---

## 2. Core Traceability & Status Mapping Gap

- **Target 6-Stage Lifecycle:** `Collection Recorded → Verified → SHG Aggregated → Quality Checked → Stored/Processed → Available for Sale`
- **Database Statuses:**
  - Collection: `produce_collections` + `produce_weighment_records`
  - Batch (`produce_batches.status`): `AGGREGATING` → `READY_FOR_QC` → `QC_PASSED` / `QC_REJECTED` → `IN_TRANSIT` → `RECEIVED_AT_WAREHOUSE` / `QUARANTINED` → `STOCKED`
  - Commercial Availability: `warehouse_stock_allocations` + `marketplace_listings.status = 'PUBLISHED'`
- **Current Frontend (`src/data/community.ts`):** Uses `"Submitted" | "Verified" | "SHG Aggregated" | "Quality Checked" | "Stored" | "Payment Processed"` — must be aligned to the canonical 6-stage lifecycle via a shared mapper.

---

## 3. Observations for Schema Safety

1. **Do NOT drop or reset:** All 12 migrations are well-designed and non-destructive.
2. **Prisma `previewFeatures` / Views:** Views in `0011` are SQL-only (`v_supply_chain_batch_trace`, `v_warehouse_stock_summary`, `v_public_transparency_metrics`) and queried via `$queryRaw` or Supabase public client unless mapped.
3. **Auth Link:** Verify how `iam_users` links to Supabase Auth `auth.users(id)` (`supabase_auth_uid` or `id` mapping) before Phase 1 user provisioning.
