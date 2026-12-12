# SECURITY_AUDIT.md — SAMAGNA Security Review (Phase 0)

## 1. Critical & High-Severity Findings

| Severity | Finding | Location | Impact | Remediation Plan |
| :--- | :--- | :--- | :--- | :--- |
| **CRITICAL** | **Client-Only Preview Auth & Role Self-Approval** | `src/components/auth/AuthPreviewProvider.tsx`, `src/lib/auth/preview-session.ts`, `OnboardingFlow.tsx`, `DemoAccountsExplorer.tsx` | Any user can open `/onboarding` or `DemoAccountsExplorer` and self-grant `APPROVED` status for any of 13 roles in `sessionStorage`. | Replace with `@supabase/ssr` server-verified `getUser()` + `iam_user_role_assignments` in PostgreSQL. Gate demo mode behind explicit non-production flag and never accept client roles. |
| **CRITICAL** | **No Server-Side Route or API Protection** | `src/app/dashboard/[role]/page.tsx`, `ProtectedDashboardGuard.tsx`, missing `src/proxy.ts` | `ProtectedDashboardGuard` is `"use client"` and checks `sessionStorage`. Server renders dashboard shell without verifying auth; zero API routes exist. | Add `src/proxy.ts` for Supabase session refresh + route gating, and enforce `requirePermission()` in every Server Component and API route handler. |
| **CRITICAL** | **Role Registry Split-Brain** | `src/types/auth.ts` vs `prisma/migrations/0012_*` | 10 of 13 frontend `UserRole` values do not match DB `iam_roles.role_code`, risking authorization bypass or broken checks if wired naively. | Create canonical role/permission registry mapping UI slugs/legacy codes to DB `role_code` and `iam_permissions`. |
| **HIGH** | **Missing Environment Configuration** | Missing `.env`, `.env.example` placeholders | `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `AUTH_SECRET` are unset. | User must create `.env` with real Supabase credentials (never commit `.env`). |
| **HIGH** | **Privileged Prisma Connection Bypasses RLS** | `src/lib/db.ts`, `prisma/migrations/0011_*` | As noted in `0011`, Prisma connects as `postgres`/service role and bypasses PostgreSQL RLS. | Every Prisma query must explicitly filter by verified `user.id`, `iam_user_assignment_scopes` (`community_id`, `centre_id`, `district_id`), and role permissions. |
| **MEDIUM** | **No Input Validation Library (`zod` missing)** | `package.json` | No schema validation on server inputs. | Install `zod` and validate all API payloads, query params, and state transitions on the server. |
| **MEDIUM** | **Client-Side Random/Timestamp IDs & Unpersisted Forms** | `RecordCollectionForm.tsx`, `MarketplaceCatalog.tsx`, `RoleDashboardWorkspace.tsx` | Collection, marketplace enquiry, and grievance forms fake success in React state without server validation or idempotency keys. | Wire all mutations to authenticated API routes using `idempotency_key` and PostgreSQL `samagna_next_ref_code()`. |
| **LOW / GOOD** | **RLS & Public Surface Baseline** | `prisma/migrations/0011_*`, `src/lib/supabase.ts` | `0011` enables RLS on all tables, revokes `anon`/`authenticated` access, and only grants `SELECT` on 5 non-PII tables + `v_public_transparency_metrics`. `db.ts` and `supabase.ts` guard against browser import of admin client. | Maintain strict separation; never import `getSupabaseAdminClient` or `getDb` in `"use client"` files. |

---

## 2. Security Checklist for Phases 1–8

- [ ] `@supabase/ssr` installed; `getUser()` used on server (never `getSession()` alone for authz).
- [ ] `SUPABASE_SERVICE_ROLE_KEY` and `DATABASE_URL` never exposed to `NEXT_PUBLIC_*`.
- [ ] Every protected API route checks: (1) authenticated user, (2) `iam_permissions`, (3) `iam_user_assignment_scopes` (community/centre isolation), (4) valid state transition.
- [ ] Dual-control enforced on finance (`FINANCE_INITIATOR` ≠ `FINANCE_APPROVER`) and `SUPER_ADMIN` blocked from finance/grievance resolution.
- [ ] Public QR traceability (`/api/trace/[token]`) and `/public-transparency` strip all collector PII.
- [ ] Atomic DB transactions + `idempotency_key` on collections, payouts, and marketplace orders.
