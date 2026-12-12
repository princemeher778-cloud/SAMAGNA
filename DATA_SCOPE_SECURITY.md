# DATA_SCOPE_SECURITY.md — Geographical & Community Isolation (Phase 2)

Implemented in [src/lib/auth/scope.ts](file:///c:/Users/rudra/innovate%20odisha/SAMAGNA/src/lib/auth/scope.ts) and [src/lib/auth/policies/resource-policy.ts](file:///c:/Users/rudra/innovate%20odisha/SAMAGNA/src/lib/auth/policies/resource-policy.ts).

## 1. Scope Resolution Hierarchy
Every active `iam_user_role_assignments` row carries zero or more `iam_user_assignment_scopes` (`STATE`, `DISTRICT`, `BLOCK`, `COMMUNITY`, `COLLECTION_CENTRE`, `WAREHOUSE`, `SHG`, `SELLER`, `ORGANISATION`).

- **Deny by default:** A user with no active scope and no matching ownership record (`collectorId`) is denied (`403 SCOPE_DENIED`).
- **District → Block → Community / Centre:** A `DISTRICT` scope grants access to child `geo_blocks`, `geo_communities`, and `geo_collection_centres` within that district only.
- **State / Super Admin:** Only explicit `STATE` scope or `SUPER_ADMIN` (`iam.users.manage`) grants cross-district governance visibility.

## 2. Attack Scenarios & Protections

1. **Cross-Community IDOR (`GET /api/collections/[id]`):**  
   Collector A (`community_id = comm-A`) requests `coll-B` (`community_id = comm-B`). `requireResourceAccess(actor, "collection", "coll-B", "read")` checks `collection.collectorId === actor.collectorId` (false) and `canAccessCommunity(actor, "comm-B")` (false) → returns `403 SCOPE_DENIED`.
2. **Self-Approval Escalation (`POST /api/admin/role-requests/[id]/approve`):**  
   Even if a user holds `iam.users.manage`, `existing.userId === actor.iamUserId` is explicitly blocked (`403 FORBIDDEN`) and enforced at the database level via `chk_role_request_not_self_reviewed`.
3. **Cross-District Reviewer Approval:**  
   A district-scoped reviewer attempting to approve a role request for another district fails `canReviewerManageTargetScope(...)` → `403 SCOPE_DENIED`.
4. **Audit Log Tampering:**  
   `requireResourceAccess(actor, "audit_log", id, "write")` denies all mutations; PostgreSQL `trg_audit_logs_append_only` rejects `UPDATE`/`DELETE` at the DB layer.
