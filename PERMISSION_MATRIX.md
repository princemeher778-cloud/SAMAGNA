# PERMISSION_MATRIX.md — Authoritative RBAC Permissions (Phase 2)

Implemented in [src/lib/auth/permissions.ts](file:///c:/Users/rudra/innovate%20odisha/SAMAGNA/src/lib/auth/permissions.ts) and enforced server-side via [require-permission.ts](file:///c:/Users/rudra/innovate%20odisha/SAMAGNA/src/lib/auth/require-permission.ts) using PostgreSQL `iam_role_permissions`.

| Canonical Role | Permitted Actions (`iam_permissions.permission_code`) |
|---|---|
| `COLLECTOR` | `community.collection.submit`, `community.collector.view_own`, `grievance.case.submit` |
| `SHG_FACILITATOR` | `community.collection.submit`, `community.representative.assist`, `grievance.case.submit` |
| `COLLECTION_MANAGER` | `produce.weighment.record`, `produce.batch.qr_issue`, `dashboard.supply_chain_monitor.view` |
| `QUALITY_INSPECTOR` | `quality.inspection.record`, `dashboard.supply_chain_monitor.view` |
| `LOGISTICS_OPERATOR` | `logistics.shipment.manage`, `dashboard.supply_chain_monitor.view` |
| `WAREHOUSE_MANAGER` | `warehouse.receipt.confirm`, `warehouse.stock.allocate`, `dashboard.supply_chain_monitor.view` |
| `FINANCE_INITIATOR` | `finance.entitlement.calculate`, `dashboard.supply_chain_monitor.view` |
| `FINANCE_APPROVER` | `finance.payout.approve`, `finance.payment.confirm`, `dashboard.supply_chain_monitor.view` |
| `SUPERVISOR_ADMIN` | `warehouse.stock.adjust_approve`, `marketplace.seller.verify`, `marketplace.commission.configure`, `audit.logs.read`, `dashboard.supply_chain_monitor.view`, `dashboard.public_snapshot.publish` |
| `SUPER_ADMIN` | `iam.users.manage`, `iam.roles.read`, `geo.hierarchy.manage`, `audit.logs.read`, `dashboard.supply_chain_monitor.view` *(blocked from finance approvals & grievance resolution)* |
| `AUDIT_REVIEWER` | `audit.logs.read`, `audit.verification.decide`, `audit.correction.approve`, `dashboard.supply_chain_monitor.view` |
| `GRIEVANCE_OFFICER` | `grievance.case.resolve`, `audit.logs.read`, `dashboard.supply_chain_monitor.view` |
| `MARKETPLACE_SELLER` | `marketplace.listing.manage`, `grievance.case.submit` |
| `MARKETPLACE_BUYER` | `marketplace.order.place`, `grievance.case.submit` |
| `AI_AUDIT_ENGINE` | `audit.ai_finding.create` *(non-human service identity only)* |
