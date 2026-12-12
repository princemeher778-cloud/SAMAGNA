# ROLE_PERMISSION_MATRIX.md — Canonical Role & Permission Registry (Phase 0)

## 1. Critical Finding: Frontend vs. Database Role Mismatch

The frontend (`src/types/auth.ts`, `src/data/roles.ts`) and database (`prisma/migrations/0012_seed_system_roles_and_permissions/migration.sql`) currently use **different role codes** for 10 of 13 roles.

### Canonical Mapping Table

| Frontend `UserRole` (`src/types/auth.ts`) | DB `iam_roles.role_code` (`0012`) | DB `registration_mode` | Primary Portals |
| :--- | :--- | :--- | :--- |
| `COLLECTOR` | `COLLECTOR` | `OPEN_SELF_REGISTRATION` | Community, Public Transparency |
| `COMMUNITY_REP` | `SHG_FACILITATOR` *(legacy mapping)* | `VERIFIED_SELF_REGISTRATION` | Community, Operations |
| `SHG_OPERATOR` | `SHG_FACILITATOR` / `MARKETPLACE_SELLER` *(split)* | `VERIFIED_SELF_REGISTRATION` | Community, Operations, Marketplace |
| `COLLECTION_STAFF` | `COLLECTION_MANAGER` | `ADMIN_PROVISIONED_ONLY` | Operations, Supply Chain Monitor |
| `QA_INSPECTOR` | `QUALITY_INSPECTOR` | `ADMIN_PROVISIONED_ONLY` | Operations, Supply Chain Monitor |
| `LOGISTICS_OFFICER` | `LOGISTICS_OPERATOR` | `ADMIN_PROVISIONED_ONLY` | Operations, Supply Chain Monitor |
| `WAREHOUSE_MANAGER` | `WAREHOUSE_MANAGER` | `ADMIN_PROVISIONED_ONLY` | Operations, Supply Chain Monitor |
| `SELLER` | `MARKETPLACE_SELLER` | `VERIFIED_SELF_REGISTRATION` | Marketplace |
| `BUYER` | `MARKETPLACE_BUYER` | `OPEN_SELF_REGISTRATION` | Marketplace |
| `AUDITOR` | `AUDIT_REVIEWER` | `ADMIN_PROVISIONED_ONLY` | AI Audit Admin, Supply Chain Monitor |
| `COMPLIANCE_OFFICER` | `SUPERVISOR_ADMIN` | `ADMIN_PROVISIONED_ONLY` | Operations, AI Audit Admin, Monitor |
| `CENTRAL_MONITOR` | `SUPERVISOR_ADMIN` / `SUPER_ADMIN` | `ADMIN_PROVISIONED_ONLY` | AI Audit Admin, Supply Chain Monitor |
| `GRIEVANCE_OFFICER` | `GRIEVANCE_OFFICER` | `ADMIN_PROVISIONED_ONLY` | AI Audit Admin, Supply Chain Monitor |
| *(Not in frontend)* | `FINANCE_INITIATOR` | `ADMIN_PROVISIONED_ONLY` | Operations, Supply Chain Monitor |
| *(Not in frontend)* | `FINANCE_APPROVER` | `ADMIN_PROVISIONED_ONLY` | Operations, Supply Chain Monitor |
| *(Service identity)* | `AI_AUDIT_ENGINE` | `SERVICE_IDENTITY_ONLY` | AI Audit Admin (automated only) |

**Resolution Strategy (Phase 2):**
- Keep `iam_roles.role_code` as the **canonical database authority** (do not rename DB roles or break `0012`).
- Introduce a single canonical registry `src/lib/auth/roles.ts` that maps frontend route slugs (`/dashboard/[role]`) and legacy frontend `UserRole` identifiers to canonical DB `role_code` values and `iam_permissions`.
- Expose `FINANCE_INITIATOR` and `FINANCE_APPROVER` cleanly in the authorization layer so maker-checker dual control is preserved.

---

## 2. Database Permission Matrix (from Migration `0012`)

| DB Role Code | Granted Permissions (`iam_permissions`) | Dual-Control / Restrictions |
| :--- | :--- | :--- |
| `COLLECTOR` | `community.collection.submit`, `community.collector.view_own`, `grievance.case.submit` | Scoped to own `collector_id` & `community_id` |
| `SHG_FACILITATOR` | `community.collection.submit`, `community.representative.assist`, `grievance.case.submit` | Requires `community_representative_authorisations` for assisted submit |
| `COLLECTION_MANAGER` | `produce.weighment.record`, `produce.batch.qr_issue`, `dashboard.supply_chain_monitor.view` | Scoped to assigned `centre_id` |
| `QUALITY_INSPECTOR` | `quality.inspection.record`, `dashboard.supply_chain_monitor.view` | Scoped to assigned `centre_id` / `district_id` |
| `LOGISTICS_OPERATOR` | `logistics.shipment.manage`, `dashboard.supply_chain_monitor.view` | Scoped to assigned shipments / routes |
| `WAREHOUSE_MANAGER` | `warehouse.receipt.confirm`, `warehouse.stock.allocate`, `dashboard.supply_chain_monitor.view` | `warehouse.stock.allocate` is dual-control flagged |
| `FINANCE_INITIATOR` | `finance.entitlement.calculate`, `dashboard.supply_chain_monitor.view` | Maker only; **cannot** approve or confirm payouts |
| `FINANCE_APPROVER` | `finance.payout.approve`, `finance.payment.confirm`, `dashboard.supply_chain_monitor.view` | Checker only (`can_approve_finance = TRUE`) |
| `SUPERVISOR_ADMIN` | `warehouse.stock.adjust_approve`, `marketplace.seller.verify`, `marketplace.commission.configure`, `audit.logs.read`, `dashboard.supply_chain_monitor.view`, `dashboard.public_snapshot.publish` | District/scope-bounded |
| `SUPER_ADMIN` | `iam.users.manage`, `iam.roles.read`, `geo.hierarchy.manage`, `audit.logs.read`, `dashboard.supply_chain_monitor.view` | `is_tech_admin_only = TRUE`; **blocked** from finance approvals & grievance resolution |
| `AUDIT_REVIEWER` | `audit.logs.read`, `audit.verification.decide`, `audit.correction.approve`, `dashboard.supply_chain_monitor.view` | Human verification of AI findings |
| `GRIEVANCE_OFFICER` | `grievance.case.resolve`, `audit.logs.read`, `dashboard.supply_chain_monitor.view` | `can_resolve_grievance = TRUE` |
| `MARKETPLACE_SELLER` | `marketplace.listing.manage`, `grievance.case.submit` | Scoped to verified `marketplace_sellers` record |
| `MARKETPLACE_BUYER` | `marketplace.order.place`, `grievance.case.submit` | Scoped to own orders |
| `AI_AUDIT_ENGINE` | `audit.ai_finding.create` | Service identity only; cannot approve corrections |
