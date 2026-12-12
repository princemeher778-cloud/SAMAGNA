# SAMAGNA

SAMAGNA is a community-first forest produce stewardship, traceability, governance, and ethical commerce platform.

## Architecture

- **Frontend (`src/app`, `src/components`, `src/data`)**: Next.js 16 (App Router), React 19, TypeScript, and Tailwind CSS 4.
  - `/` — Homepage & supply-chain overview
  - `/community` — Community Portal Dashboard (demo data)
  - `/public-transparency` — Open Public Transparency Dashboard (demo data, no login required)
  - `/login` & `/register` — Auth entry with Development Preview Demo Accounts Explorer
  - `/onboarding` — 3-step Community Selection, Role Request & Verification Status flow
  - `/dashboard/[role]` & `/dashboard/profile` — 13 role-specific workspaces guarded for backend verification
- **Database & Schema (`prisma/`, `scripts/`, `src/lib/db.ts`, `src/lib/supabase.ts`)**: Normalized Supabase PostgreSQL Prisma 7 schema, migrations, and RLS policies.

## Local Development

```bash
npm install
npm run dev
```

## Verification Scripts

```bash
npm run lint
npm run typecheck
npm run build
```
