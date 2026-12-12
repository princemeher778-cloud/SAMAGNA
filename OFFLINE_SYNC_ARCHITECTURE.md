# OFFLINE_SYNC_ARCHITECTURE.md — Phase 3B Offline-First Operations

## 1. Dexie IndexedDB Schema (`src/lib/offline/db.ts`)
- **`syncQueue`**: `++id, &idempotencyKey, operationType, status, nextRetryAt, createdAt`
- **`cachedCatalogue`**: `&key, cachedAt` (stores `/api/produce/catalogue` for offline form rendering)
- **`localAttachments`**: `++id, &localId, createdAt` (stores photo `Blob`s locally until uploaded via `POST /api/uploads/evidence`)

## 2. Sync States & Backoff
- `SAVED_LOCALLY` → `WAITING_TO_SYNC` → `SYNCING` → `SYNCED` | `SYNC_FAILED` | `CONFLICT`
- Failed network/server attempts increment `retryCount` and schedule `nextRetryAt = now + min(300_000, 2^retryCount * 2000)`.
- Local items are **never** marked `SYNCED` before server acknowledgement.

## 3. Conflict & Security Guarantees (`POST /api/sync`)
- Maximum 25 operations per batch, Zod-validated.
- Server resolves `actor` from Supabase Auth + PostgreSQL `iam_user_role_assignments` + `iam_user_assignment_scopes` (never trusting client-supplied `userId`, `collectorId`, `communityId`, or `role`).
- **Idempotent replay:** Identical `idempotencyKey` + matching payload returns `SYNCED`; differing payload with reused `idempotencyKey` returns `CONFLICT`.
- **State conflicts:** Incompatible server transitions return `CONFLICT` with `serverConflictData` for explicit user resolution in `ConflictDrawer.tsx` (never silently overwriting server state).
