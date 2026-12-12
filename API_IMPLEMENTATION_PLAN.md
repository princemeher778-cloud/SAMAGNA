# API_IMPLEMENTATION_PLAN.md — SAMAGNA Backend API Roadmap (Phase 0)

Currently **0 API routes** exist under `src/app/api/`. All endpoints below will use Zod validation, server-side Supabase Auth (`getUser()` / `getClaims()`), `iam_permissions` + `iam_user_assignment_scopes` authorization, Prisma transactions, and `audit_logs` recording.

---

## Phase 1 — Authentication & Profile
- `POST /api/auth/register` — Create Supabase Auth user + `iam_users` profile row (default unprivileged state, `PENDING_APPROVAL` for restricted roles).
- `POST /api/auth/login` — Email/password sign-in via `@supabase/ssr` server client + `iam_login_audit_events`.
- `POST /api/auth/logout` — Revoke Supabase session cookies + audit event.
- `POST /api/auth/forgot-password` — Trigger Supabase password reset email.
- `GET /api/auth/callback` — Handle email verification / password recovery PKCE code exchange.
- `GET /api/me` & `PATCH /api/me` — Return verified user profile, active role assignments, and scopes; update safe profile preferences (`preferred_language`, notification flags).
- `POST /api/onboarding/request-role` — Submit community + role request (`OPEN_SELF_REGISTRATION` vs `VERIFIED_SELF_REGISTRATION` / `ADMIN_PROVISIONED_ONLY`).

## Phase 2 — RBAC, Scopes & Admin Governance
- `GET /api/admin/role-requests` — List pending role requests (`iam.users.manage`).
- `POST /api/admin/role-requests/[id]/decision` — Approve/reject role assignment with scope (`district_id`, `community_id`, `centre_id`, `warehouse_id`) + `audit_logs`.
- `GET /api/geo/hierarchy` — Authorized districts, blocks, communities, centres, warehouses.

## Phase 3 — Collection Management
- `GET /api/collections` — List collections filtered by user's `iam_user_assignment_scopes` or own `collector_id`.
- `POST /api/collections` — Validate with Zod, enforce `idempotency_key`, verify `produce_products` & `geo_collection_centres`, create `produce_collections` + `produce_collection_items` + `audit_logs` in `$transaction`.
- `GET /api/collections/[id]` — Scope-checked single collection + receipt reference.
- `PATCH /api/collections/[id]` — Edit only before verification, by authorized owner/staff.
- `POST /api/collections/[id]/verify` — Record weighment (`produce_weighment_records`) & verify (`COLLECTION_MANAGER`).

## Phase 4 — Quality Control & Batch Traceability
- `POST /api/batches` — Aggregate verified collection items into `produce_batches` + `produce_batch_items` (preserving origin links) + issue `produce_batch_qr_codes`.
- `GET /api/batches` & `GET /api/batches/[id]` — Authorized batch & status history.
- `POST /api/batches/[id]/inspections` — Record `quality_inspections`, `quality_moisture_readings`, `quality_verification_decisions` (`QUALITY_INSPECTOR`), transitioning status (`READY_FOR_QC` → `QC_PASSED` / `QC_REJECTED`).
- `GET /api/trace/[token]` — **Public privacy-safe** QR traceability endpoint returning only approved produce, centre/district, quality grade, and lifecycle stage (zero collector PII).

## Phase 5 — Financial & Payment Management
- `POST /api/finance/entitlements/calculate` — Compute `calculated_amount_paise`, adjustments, `payable_amount_paise` (`FINANCE_INITIATOR`).
- `POST /api/finance/payouts` — Initiate `finance_payout_requests` (`FINANCE_INITIATOR`).
- `POST /api/finance/payouts/[id]/approve` — Checker approval (`FINANCE_APPROVER`, enforcing maker ≠ checker).
- `POST /api/finance/payouts/[id]/confirm-payment` — Record `finance_payment_records` (`paid_amount_paise`, bank/PFMS ref) (`FINANCE_APPROVER`).
- `GET /api/finance/statements` — Collector/SHG payment history & statements.

## Phase 6 — Marketplace
- `GET /api/marketplace/listings` — Public published listings joined with real `available_grams`.
- `POST /api/marketplace/listings` — Create/update listing backed by `marketplace_listing_allocations` (`MARKETPLACE_SELLER`).
- `POST /api/marketplace/enquiries` — Persist buyer enquiry.
- `POST /api/marketplace/orders` — Transactional order creation with `idempotency_key`, row-level stock check/reservation (`SELECT ... FOR UPDATE` / atomic decrement) to prevent overselling (`MARKETPLACE_BUYER`).

## Phase 7 — Operations, Grievances & Public Transparency
- `POST /api/logistics/shipments`, `POST /api/warehouse/receipts`, `POST /api/warehouse/allocations`
- `POST /api/grievances` & `POST /api/grievances/[id]/resolve` (`GRIEVANCE_OFFICER`)
- `GET /api/transparency/summary` — Reads `v_public_transparency_metrics` (k-anonymised, `is_suppressed_small_group = FALSE`).
