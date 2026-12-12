# ROLE_MAPPING.md — Canonical Role Mapping Registry (Phase 2)

Implemented in [src/lib/auth/roles.ts](file:///c:/Users/rudra/innovate%20odisha/SAMAGNA/src/lib/auth/roles.ts).  
Database authority: `iam_roles` seeded in [0012_seed_system_roles_and_permissions](file:///c:/Users/rudra/innovate%20odisha/SAMAGNA/prisma/migrations/0012_seed_system_roles_and_permissions/migration.sql).

## Canonical Mapping Table

| Frontend role (`src/types/auth.ts`) | Database role (`iam_roles.role_code`) | Canonical role | Dashboard |
|---|---|---|---|
| `COLLECTOR` | `COLLECTOR` | `COLLECTOR` | `/dashboard/collector` |
| `COMMUNITY_REP` | `SHG_FACILITATOR` | `SHG_FACILITATOR` | `/dashboard/community-rep` |
| `SHG_OPERATOR` | `SHG_FACILITATOR` | `SHG_FACILITATOR` | `/dashboard/shg-operator` |
| `COLLECTION_STAFF` | `COLLECTION_MANAGER` | `COLLECTION_MANAGER` | `/dashboard/collection-staff` |
| `QA_INSPECTOR` | `QUALITY_INSPECTOR` | `QUALITY_INSPECTOR` | `/dashboard/qa-inspector` |
| `LOGISTICS_OFFICER` | `LOGISTICS_OPERATOR` | `LOGISTICS_OPERATOR` | `/dashboard/logistics-officer` |
| `WAREHOUSE_MANAGER` | `WAREHOUSE_MANAGER` | `WAREHOUSE_MANAGER` | `/dashboard/warehouse-manager` |
| `SELLER` | `MARKETPLACE_SELLER` | `MARKETPLACE_SELLER` | `/dashboard/seller` |
| `BUYER` | `MARKETPLACE_BUYER` | `MARKETPLACE_BUYER` | `/dashboard/buyer` |
| `AUDITOR` | `AUDIT_REVIEWER` | `AUDIT_REVIEWER` | `/dashboard/auditor` |
| `COMPLIANCE_OFFICER` | `SUPERVISOR_ADMIN` | `SUPERVISOR_ADMIN` | `/dashboard/compliance-officer` |
| `CENTRAL_MONITOR` | `SUPER_ADMIN` | `SUPER_ADMIN` | `/dashboard/central-monitor` |
| `GRIEVANCE_OFFICER` | `GRIEVANCE_OFFICER` | `GRIEVANCE_OFFICER` | `/dashboard/grievance-officer` |
| *(Backend maker)* | `FINANCE_INITIATOR` | `FINANCE_INITIATOR` | `/dashboard/profile` *(until dedicated finance route)* |
| *(Backend checker)* | `FINANCE_APPROVER` | `FINANCE_APPROVER` | `/dashboard/profile` *(until dedicated finance route)* |
| *(Non-human service)* | `AI_AUDIT_ENGINE` | `AI_AUDIT_ENGINE` | None (`canInteractiveLogin = false`) |

## Classification: Community vs. Operational vs. System Roles
- **Community-level:** `COLLECTOR`, `SHG_FACILITATOR`, `MARKETPLACE_SELLER`, `MARKETPLACE_BUYER`
- **Operational-level:** `COLLECTION_MANAGER`, `QUALITY_INSPECTOR`, `LOGISTICS_OPERATOR`, `WAREHOUSE_MANAGER`, `FINANCE_INITIATOR`
- **System / Governance-level:** `FINANCE_APPROVER`, `SUPERVISOR_ADMIN`, `SUPER_ADMIN`, `AUDIT_REVIEWER`, `GRIEVANCE_OFFICER`
- **Service-only:** `AI_AUDIT_ENGINE` (blocked from human role requests via `isServiceRole()`)
