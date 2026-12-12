# BACKEND_AUDIT.md — SAMAGNA Technical Audit (Phase 0)

**Repository:** `SAMAGNA` (`c:\Users\rudra\innovate odisha\SAMAGNA`)  
**Stack Detected:** Next.js `16.5.1` (App Router, `cacheComponents: true`, `partialPrefetching: true`), React `19.3.1`, TypeScript `5.7.2`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), Prisma `7.0.0` (`@prisma/adapter-pg`, `pg`), `@supabase/supabase-js` `2.49.1`, Vitest `3.0.0`.

---

## 1. Executive Summary

SAMAGNA currently has:
- **A polished, responsive frontend** with 13 role dashboard views, English/Odia/Hindi localization, Easy Mode / Standard Mode, and a consistent visual identity.
- **A comprehensive PostgreSQL/Prisma schema** (101 models across 12 SQL migrations in `prisma/migrations/0001`–`0012`), including RLS policies, operational views, immutable QR triggers, dual-control permission flags, and seeded system roles/permissions.
- **Zero live backend routes or server actions**: there are **no files under `src/app/api/`**, **no `"use server"` actions**, and **no `proxy.ts` / `middleware.ts`**.
- **Client-only preview/mock auth and data**: all authentication, onboarding, role verification, collections, tracking, marketplace, finance, and transparency views currently run on `window.sessionStorage` (`AuthPreviewProvider`) and static files under `src/data/`.

---

## 2. Module-by-Module Status

| Module | Current State | Evidence / Files | Gaps & Issues |
| :--- | :--- | :--- | :--- |
| **Database & Prisma** | **Partially Configured** | `prisma/schema.prisma` (1,965 lines, 101 models), `prisma/migrations/0001`–`0012`, `src/lib/db.ts`, `scripts/check-db.ts` | `.env` does not exist; `DATABASE_URL` / `DIRECT_URL` not configured; migrations not yet verified against live DB; no seed data for `geo_*` or `produce_*` catalog tables. |
| **Supabase Client** | **Partially Implemented** | `src/lib/supabase.ts` (`getSupabaseAdminClient`, `getSupabasePublicClient`) | `@supabase/ssr` is **not installed**; no cookie-based SSR server/browser auth clients; no `proxy.ts` session refresh. |
| **Authentication** | **Frontend Demo Only** | `src/components/auth/AuthPreviewProvider.tsx`, `LoginForm.tsx`, `RegisterForm.tsx`, `src/lib/auth/preview-session.ts` | Uses `window.sessionStorage` (`samagna_dev_preview_session_v1`); `LoginForm` and `RegisterForm` use `setTimeout` and never call Supabase Auth; password reset is a static notice; `DemoAccountsExplorer` grants instant `APPROVED` preview roles in browser storage. |
| **RBAC & Onboarding** | **Broken / Mismatched** | `src/types/auth.ts`, `src/data/roles.ts`, `src/components/onboarding/OnboardingFlow.tsx`, `ProtectedDashboardGuard.tsx`, `prisma/migrations/0012_*` | **Critical mismatch**: Frontend defines 13 `UserRole` codes (`QA_INSPECTOR`, `SELLER`, `BUYER`, etc.) while DB `iam_roles` seeds 14 human + 1 service role (`QUALITY_INSPECTOR`, `MARKETPLACE_SELLER`, `MARKETPLACE_BUYER`, etc.). `ProtectedDashboardGuard` is client-only; `OnboardingFlow` allows self-simulating `APPROVED` status. |
| **Collection Management** | **Frontend Demo Only** | `src/components/community/RecordCollectionForm.tsx`, `EasyModeCollectionWizard.tsx`, `CommunityDashboard.tsx`, `src/data/community.ts` | Appends `SMG-DEMO-*` records to React component state; lost on refresh; no API, no DB persistence, no offline queue/sync. |
| **Quality & Batch Traceability** | **Frontend Demo Only** | `src/components/community/CollectionTracking.tsx`, `src/components/portals/OperationsPortalView.tsx`, `src/data/community.ts` | Uses `DEMO_TRACKING_BATCHES` and `TRACKING_STAGES` (`Submitted` → `Payment Processed`), which mismatches both the required 6-stage lifecycle (`Collection Recorded → Verified → SHG Aggregated → Quality Checked → Stored/Processed → Available for Sale`) and DB `produce_batches.status`. No QR endpoint or inspection API. |
| **Finance & Payments** | **Frontend Demo Only** | `src/data/role-dashboards.ts`, `src/components/community/MarketPricesSection.tsx` | Hardcoded INR strings; no integer paise calculations, no `finance_collector_entitlements`, no maker/checker payout workflow. |
| **Marketplace** | **Frontend Demo Only** | `src/components/marketplace/MarketplaceCatalog.tsx`, `src/data/samagna.ts`, `RoleDashboardWorkspace.tsx` | `MARKETPLACE_PREVIEW_PRODUCTS` static array; enquiry modal sets local `enquirySent = true` without persistence; buyer cart in `RoleDashboardWorkspace` is local state. |
| **Operations, Audit & Governance** | **Frontend Demo Only** | `src/components/portals/OperationsPortalView.tsx`, `AiAuditPortalView.tsx`, `RoleDashboardWorkspace.tsx` | Static/demo data; grievance form in `RoleDashboardWorkspace` sets local `grievanceSubmittedNote = true` without saving to `grievance_cases`. |
| **Public Transparency** | **Frontend Demo Only** | `src/components/public-transparency/PublicTransparencyPortal.tsx`, `src/lib/transparency-summary.ts`, `src/data/public-transparency.ts` | Reads `PUBLIC_TRANSPARENCY_SNAPSHOT` from static TS file instead of `v_public_transparency_metrics` / `dashboard_public_aggregate_snapshots`. |
| **Testing & Tooling** | **Minimal** | `src/lib/__tests__/samagna-core.test.ts` (4 tests) | `tsc --noEmit` and `vitest run` pass, but only 4 static data/i18n tests exist. Zero API, auth, RBAC, DB, or workflow tests. `zod` is not installed. |

---

## 3. What Currently Works vs. What Is Missing

- **Works:** Next.js 16 + React 19 + TypeScript compilation (`npm run typecheck`), Vitest runner (`npm run test`), Prisma schema validation (`prisma/schema.prisma`), UI shell, 13 role dashboard layouts, i18n (`en`, `or`, `hi`), Easy/Standard mode toggle.
- **Missing Infrastructure:** `.env` file, `@supabase/ssr`, `zod`, `src/app/api/**`, `src/proxy.ts`, server-side auth/RBAC helpers, database seed for geography/produce/seasons, and offline IndexedDB/sync queue.
