# TRACEABILITY_WORKFLOW.md — Phase 3B QR Tags, Public Verification & PDFs

## 1. QR Issuance (`POST / GET /api/batches/[id]/qr`)
- Requires authenticated user with `PRODUCE_BATCH_QR_ISSUE` / `PRODUCE_WEIGHMENT_RECORD` / `DASHBOARD_SUPPLY_CHAIN_MONITOR_VIEW` and centre scope access.
- Idempotently creates or retrieves an active `ProduceBatchQrCode` (`qrPayloadToken`: 12 random bytes `base64url`).
- Records `BATCH_QR_ISSUED` in `audit_logs`.

## 2. Privacy-Safe Public Verification (`/verify/[code]` & `GET /api/verify/[code]`)
- **Approved public fields only:** `batchCode`, `productName`, `categoryName`, `collectionCentreName`, `districtName`, `totalNetGrams`, `totalBags`, `status`, `qualityGrade`, `createdAt`, `verifiedAt`, and sanitized milestones.
- **Strictly excluded:** Collector names, phone numbers, personal IDs, bank details, and payout amounts.

## 3. PDF Generation (`src/lib/pdf/documents.ts`)
- **`GET /api/collections/[id]/receipt.pdf`:** Authenticated + scoped (`isOwner` or centre staff). Renders gross/tare/net weight, bag count, integer-paise rate/total, and explicit `Payment Status: Pending Finance Verification`.
- **`GET /api/batches/[id]/tag.pdf`:** Authenticated + scoped. Embeds QR code PNG (`qrcode`) + batch origin metadata and `/verify/[code]` URL.
