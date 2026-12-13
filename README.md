# SAMAGNA – Smart Forest Produce Supply Chain & Tribal Livelihood Platform

**SAMAGNA (ସମଗ୍ନ)** is an end-to-end digital procurement, custody traceability, quality inspection, and B2B/B2C trade platform built for Minor Forest Produce (MFP) ecosystems across Odisha.

---

## 1. Project Overview

SAMAGNA connects forest-dependent collectors, Self-Help Groups (SHGs), collection centres, processing units, logistics carriers, institutional cooperatives, and commercial buyers on a single verifiable ledger.

- **Who it serves:** Tribal & forest-dependent collectors, SHGs, Collection Centre Managers, Depot & Inventory Managers, Facilitators, Processing/Logistics partners, Institutional Administrators, and B2B/B2C buyers.
- **How it improves supply chains:** Replaces paper-based weighment and opaque middleman pricing with digital weighment receipts, QR-coded sack tags, moisture/shrinkage accounting, and direct-to-account Minimum Support Price (MSP) settlement tracking.
- **Community empowerment:** Provides a dedicated **Community Portal (`/community`)** with an Easy Mode toggle, bilingual English/Odia (`en`/`or`) support, and offline-first IndexedDB synchronization (`Dexie`) for low-connectivity forest regions.

---

## 2. Problem Statement

1. **Opaque Pricing & Intermediary Deductions:** Forest collectors often lack real-time visibility into statutory MSP floor rates and market prices.
2. **Paper-Based Custody Gaps:** Manual registers make it difficult to trace produce from forest collection to processing and final sale.
3. **Shrinkage & Quality Disputes:** Moisture loss and grading discrepancies between collection centres and regional depots lead to revenue leakage.
4. **Low-Connectivity Field Operations:** Rural collection centres frequently operate with intermittent internet access.

---

## 3. Our Solution

SAMAGNA addresses these challenges through:
- **Digital Weighment & Receipts:** Instant generation of verifiable collection receipts (`/collection/receipt/[code]`) and PDFs (`/api/receipts/[code]/pdf`).
- **QR-Coded Sack Tags & Public Verification:** Every lot and sack receives a short code and QR tag (`/collection/tag/[code]`, `/verify/[code]`) for end-to-end provenance.
- **Community Portal (`/community`):** Collector & SHG hub to record harvests, check Odisha MSP & market rates, track batches, and view settlement status.
- **Offline-First Sync (`/api/sync`, `Dexie`):** Field operations queue locally in IndexedDB and synchronize when connectivity returns.
- **Role-Based Operations & Trade:** Dedicated portals for Collection (`/collection`), Inventory (`/inventory`), Processing (`/processing`), Logistics (`/logistics`), Distribution (`/distribution`), B2B Trade (`/trade`), Consumer Store (`/store`), Revenue Reconciliation (`/revenue`), and Admin (`/admin`).

---

## 4. Key Features

- **Role-Based Authentication & RBAC:** JWT session management (`jose`) with `bcryptjs` password hashing and server-side route/API guards.
- **Community Portal (`/community`):** Harvest recording, Easy/Standard mode toggle, Odisha-wide district filtering, MSP rate cards, and SHG settlement tracking.
- **Collector & Collection Operations (`/collector`, `/collection`):** Digital weighment, moisture/grade capture, photo evidence upload, and receipt/tag PDF generation (`pdfkit`, `qrcode`).
- **Product Traceability (`/verify`, `/verify/[code]`):** Public batch and lot verification with audit timeline.
- **Inventory & Shrinkage Math (`/inventory`):** Lot tracking, moisture/shrinkage calculations (`src/lib/shared/shrinkageMath.ts`), and warehouse dispatch.
- **B2B Trade & Consumer Marketplace (`/trade`, `/store`, `/distribution`):** RFQ workflows, B2B listings/orders, and D2C consumer storefront with cart and order tracking.
- **Revenue & Royalty Reconciliation (`/revenue`, `/admin`):** Settlement schedules, invoices, adjustments, and ecosystem royalty reporting.
- **Bilingual Support (`en` / `or`):** 189+ verified i18n keys across English and Odia (`src/i18n/en.json`, `src/i18n/or.json`).
- **Offline Sync (`Dexie`):** Local IndexedDB queue with conflict resolution drawer (`/settings/sync`).
- **Maitriyam Assistant:** Built-in bilingual FAQ/tool-assisted helper (`/api/assistant/chat`, `/api/public/assistant/chat`).

---

## 5. User Roles

| Role | Primary Workspace | Responsibilities |
| :--- | :--- | :--- |
| **Collector / SHG Member** | `/collector`, `/community` | Record harvests, view MSP rates, track personal/SHG batches and payouts |
| **Collection Centre Manager** | `/collection` | Weighment, quality grading, receipt & sack tag issuance |
| **Facilitator** | `/facilitator` | Field onboarding, batch handoff, and centre coordination |
| **Inventory / Depot Manager** | `/inventory` | Warehouse stock, shrinkage reconciliation, dispatch |
| **Processing & Logistics** | `/processing`, `/logistics` | Value-addition jobs, carrier assignment, shipment tracking |
| **B2B / Consumer Buyer** | `/trade`, `/store` | Browse produce catalogue, submit RFQs, place B2B/D2C orders |
| **Institutional / Admin** | `/admin`, `/institutional`, `/revenue` | Ecosystem oversight, contracts, revenue reconciliation, audit reports |

---

## 6. System Architecture

```mermaid
flowchart TB
  subgraph Client["Next.js App Router (React 18 + Tailwind CSS)"]
    UI["Role Portals & Community Hub"]
    Store["Zustand + Dexie (IndexedDB Offline Queue)"]
    UI <--> Store
  end

  subgraph API["Next.js Route Handlers (/api/*)"]
    Auth["Auth & RBAC (jose + bcryptjs)"]
    Domain["Collection, Inventory, Trade, Revenue, Sync APIs"]
    PDF["PDF & QR Generators (pdfkit + qrcode)"]
  end

  subgraph Data["PostgreSQL + Prisma ORM"]
    DB[("Prisma Schema & Migrations")]
  end

  Client -->|HTTPS / JSON| API
  API --> Auth
  API --> Domain
  API --> PDF
  Domain --> DB
```

---

## 7. Technology Stack

- **Frontend:** Next.js `14.2.35` (App Router), React `18.3.1`, TypeScript `5.6.3`, Tailwind CSS `3.4.14`, Lucide Icons (`lucide-react`), Radix Dialog (`@radix-ui/react-dialog`)
- **State & Offline:** Zustand `5.0.15`, Dexie `4.0.8` (IndexedDB)
- **Backend & APIs:** Next.js Route Handlers, Zod `3.25.76` validation, `pdfkit` `0.20.2`, `qrcode` `1.5.4`
- **Database:** PostgreSQL with Prisma ORM `5.22.0` (`@prisma/client`)
- **Authentication:** `jose` `6.2.13` (JWT), `bcryptjs` `3.0.3`
- **Testing & QA:** `tsx`, Playwright (`@playwright/test` `1.65.0`), ESLint `8.57.1`

---

## 8. Project Directory Structure

```text
├── prisma/                  # Prisma schema, SQL migrations, and database seed
├── public/                  # Static product imagery, icons, and demo media
├── scripts/                 # Automated QA, security, RBAC, i18n, and feature test scripts
├── src/
│   ├── app/                 # Next.js App Router pages and /api/* route handlers
│   │   ├── api/             # REST endpoints (batches, sync, trade, revenue, pdf, etc.)
│   │   ├── community/       # Community Portal (/community)
│   │   ├── collector/       # Collector interface
│   │   ├── collection/      # Collection centre & receipts/tags
│   │   ├── store/           # Consumer marketplace
│   │   └── ...              # Inventory, logistics, processing, trade, admin, verify
│   ├── components/          # Reusable UI, shell, landing, and portal components
│   ├── context/             # Application React context
│   ├── demo/                # Demo seed data
│   ├── i18n/                # English (en.json) and Odia (or.json) translations
│   ├── lib/                 # Domain logic, server helpers, auth, rate limiting, PDFs
│   └── store/               # Zustand client stores
├── .env.example             # Safe environment variable template
├── LICENSE                  # MIT License
└── package.json             # Dependencies and npm scripts
```

---

## 9. Installation and Setup

### Prerequisites
- Node.js 20+ and npm
- PostgreSQL 15+ (for full database-backed persistence; demo/seed mode also available)

### Steps
```bash
# 1. Clone the repository
git clone https://github.com/princemeher778-cloud/SAMAGNA-innovate-odisha-3-0.git
cd SAMAGNA-innovate-odisha-3-0

# 2. Install dependencies (runs prisma generate via postinstall)
npm install

# 3. Configure environment variables
cp .env.example .env.local
# Edit .env.local with your DATABASE_URL and JWT_SECRET

# 4. Run database migrations and seed (when PostgreSQL is configured)
npx prisma migrate deploy
npx prisma db seed

# 5. Start the development server
npm run dev
```

---

## 10. Environment Variables

See `.env.example` for the full template. Never commit `.env` or `.env.local` to source control.

| Variable | Description |
| :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret key for signing session tokens |
| `NEXT_PUBLIC_APP_URL` | Public base URL of the application |

---

## 11. Demo Login

The platform supports demo role workflows via `/login` and `/demo` for evaluator walkthroughs. Refer to `prisma/seed.ts` and `src/demo/seedData.ts` for seeded demo role profiles. Do not use demo credentials in production deployments.

---

## 12. API Documentation

Key API route groups under `src/app/api/`:
- `GET /api/health` — Service health check
- `POST /api/sync` — Offline-to-server batch synchronization
- `GET/POST /api/batches` — Collection batch management
- `GET /api/rates` — MSP and produce rate reference
- `GET /api/receipts/[code]/pdf` & `GET /api/tags/[code]/pdf` — Printable PDF receipt and QR sack tag generation
- `GET/POST /api/trade/*` — B2B listings, RFQs, orders, and distribution channels
- `GET/POST /api/consumer/*` — Storefront products, orders, account, and grievances
- `GET/POST /api/revenue/*` — Reconciliation, settlements, invoices, and schedules

---

## 13. IoT Sensor Integration

- **Current Status:** Moisture, weight, and environmental quality checks are supported in the data model and UI workflows using **simulated/manual entry** for demonstration. Hardware ESP32/DHT22 telemetry ingestion is planned for future field pilot phases.

---

## 14. Screenshots

> _Place verified UI screenshots in `public/screenshots/` and link them here prior to final presentation._

- **Landing & Value Chain:** `public/screenshots/landing.png` *(placeholder)*
- **Community Portal (`/community`):** `public/screenshots/community-portal.png` *(placeholder)*
- **Collection & Receipt (`/collection`):** `public/screenshots/collection.png` *(placeholder)*

---

## 15. Testing and Validation

Verified checks in this repository:
```bash
# ESLint
npm run lint

# TypeScript typecheck
npx tsc --noEmit

# Production build
npm run build

# i18n key parity (189 keys)
npm run test:i18n

# Backend security & rate-limiting suite (22/22 checks)
npm run test:backend
```

---

## 16. Deployment Guide

The repository includes configuration for Vercel (`vercel.json`), Netlify (`netlify.toml`), and Render (`render.yaml`).
1. Set `DATABASE_URL` and `JWT_SECRET` in your hosting provider's environment settings.
2. Run `npm run build` as the build command.
3. Run `npx prisma migrate deploy` against your production PostgreSQL instance.

---

## 17. Roadmap

- **Completed:** Multi-role portals, Community Portal (`/community`), offline IndexedDB sync, PDF/QR receipt & tag generation, B2B/D2C trade workflows, revenue reconciliation, bilingual `en`/`or` support.
- **In Progress:** End-to-end Playwright test coverage expansion and live PostgreSQL pilot hardening.
- **Future Enhancements:** Direct ESP32/BLE digital weighing scale & moisture sensor integration, live payment gateway webhooks.

---

## 18. Limitations

- Demo seed data and simulated sensor/settlement statuses are used when running without a live PostgreSQL/payment backend.
- Hardware IoT telemetry is currently simulated/manual-entry rather than live-streamed from physical ESP32 devices.

---

## 19. Contribution Guidelines

1. Fork or clone the repository.
2. Create a feature branch (`git checkout -b feat/your-feature`).
3. Run `npm run lint`, `npx tsc --noEmit`, and `npm run build` before committing.
4. Submit a pull request with a clear description of your changes.

---

## 20. License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
