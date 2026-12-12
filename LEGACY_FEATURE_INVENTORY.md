# LEGACY_FEATURE_INVENTORY.md — `Rudra4451/Samagna` Audit

**Legacy Reference Repository:** `https://github.com/Rudra4451/Samagna` (`HEAD: afd04fd`, read-only inspection)  
**Legacy Stack:** Next.js `14.2.35`, React `18.3.1`, Prisma `5.22.0`, custom JWT/bcryptjs auth (`src/lib/server/auth.ts`), Dexie `4.0.8` offline queue (`src/lib/db.ts`), Zustand (`src/store/useAppStore.ts`), PDFKit (`src/lib/server/pdf/*`), QRCode (`qrcode`).

---

## Classification Summary

| Feature Area | Legacy Evidence | Classification | Notes |
|---|---|---|---|
| **Collector Pickup Request** | `src/app/collector/page.tsx`, `src/app/api/sync/route.ts`, `src/lib/db.ts` | **PRESENT BUT PARTIALLY IMPLEMENTED / DEMO** | Rich mobile UX (stepper, Odia/English, speech, photo), but uses `DEMO_COLLECTORS`/`DEMO_PRODUCT`/`DEMO_FACILITATOR` from `src/demo/seed.ts` and converts `pickup_request` sync directly into `Batch` records. |
| **SHG Facilitator Workflow** | `src/app/facilitator/page.tsx`, `src/components/onboarding/FacilitatorOnboarding.tsx` | **DEMO / MOCK DATA** | Hardcoded initial `GroupMember[]` (`Raimati Soren`, `Sunita Majhi`, `Gita Murmu`); lacks real community-scoped DB queries. |
| **Collection Centre & Digital Weighment** | `src/app/collection/page.tsx`, `src/app/api/collection/verify/route.ts`, `src/app/collection/receipt/[code]/page.tsx` | **PRESENT AND FUNCTIONAL (with Demo Fallbacks)** | Gross/tare/net weight validation, SHA-256 payload hash idempotency, receipt generation, and QR tagging; falls back to demo state when DB is unconfigured. |
| **Batch Traceability & QR Tagging** | `src/app/api/batches/route.ts`, `src/app/api/batches/[id]/route.ts`, `src/app/verify/[code]/page.tsx`, `src/app/collection/tag/[code]/page.tsx` | **MISSING FROM NEW APPLICATION** | Full batch creation, QR code generation, public verification slug (`src/lib/server/verificationSlug.ts`), printable tags. |
| **PDF Receipts, Tags & Audit Dossiers** | `src/app/api/receipts/[code]/pdf/route.ts`, `src/app/api/tags/[code]/pdf/route.ts`, `src/app/api/audit/[entityId]/pdf/route.ts` | **MISSING FROM NEW APPLICATION** | Server-side PDFKit generation for collection receipts, sack tags, and audit dossiers. |
| **Offline-First Sync (Dexie)** | `src/lib/db.ts`, `src/lib/useOffline.ts`, `src/app/api/sync/route.ts`, `src/components/sync/SyncDrawer.tsx`, `ConflictDrawer.tsx` | **MISSING FROM NEW APPLICATION** | Dexie IndexedDB queue, `SyncStatusBadge`, conflict drawer, idempotency key + payload hash checks. |
| **Warehouse, Inventory & Shrinkage** | `src/app/inventory/page.tsx`, `src/app/api/inventory/verify/route.ts`, `src/lib/shared/shrinkageMath.ts` | **MISSING FROM NEW APPLICATION** | Arrival reweighment, shrinkage variance math, discrepancy handling. |
| **Logistics & Shipments** | `src/app/logistics/page.tsx`, `src/app/api/logistics/shipments/route.ts`, `src/lib/server/logistics.ts` | **MISSING FROM NEW APPLICATION** | Carrier registration, shipment creation, delivery confirmation. |
| **Processing Network** | `src/app/processing/page.tsx`, `src/app/api/processing/requests/route.ts`, `src/lib/server/processing.ts` | **MISSING FROM NEW APPLICATION** | Facility registry, processing requests, jobs, mass-balance reconciliation. |
| **B2B Trade, Consumer Store & Distribution** | `src/app/trade/page.tsx`, `src/app/store/page.tsx`, `src/app/distribution/page.tsx`, `src/app/api/trade/*`, `src/app/api/consumer/*` | **MISSING FROM NEW APPLICATION** | RFQs, listings, B2B orders, consumer cart/checkout, distribution channels. |
| **Institutional & Revenue Reconciliation** | `src/app/institutional/page.tsx`, `src/app/revenue/page.tsx`, `src/app/api/revenue/*`, `src/app/api/institutional/*` | **MISSING FROM NEW APPLICATION** | Invoices, settlements, royalty reporting, financial math. |
| **Maitriyam Assistant** | `src/lib/assistant/*`, `src/app/api/assistant/chat/route.ts`, `src/components/maitriyam/MaitriyamLauncher.tsx` | **MISSING FROM NEW APPLICATION** | Deterministic FAQ matcher (`faq.en.json`, `faq.or.json`) + launcher UI. |
| **Legacy Auth & Demo Controls** | `src/lib/server/auth.ts`, `src/app/demo/*`, `src/demo/seed.ts` | **NOT SUITABLE FOR DIRECT PORTING** | Custom JWT/password auth and hardcoded demo identities are superseded by SAMAGNA's Supabase SSR Auth + Phase 2 RBAC. |
| **Authentication, RBAC & Governance** | `src/app/api/auth/*`, `src/app/admin/page.tsx` | **ALREADY IMPLEMENTED IN NEW APPLICATION** | Superseded by Phase 1 Supabase Auth + Phase 2 `iam_roles`, `iam_role_requests`, `iam_user_assignment_scopes`, and hash-chained `audit_logs`. |
