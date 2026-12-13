'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  ShieldCheck,
  Lock,
  User,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  Leaf,
  BadgeCheck,
  Loader2,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SamagnaLogo } from '@/components/ui/SamagnaLogo';
import { getSafeRedirectDestination } from '@/lib/authRedirect';

interface TestPersona {
  username: string;
  category: 'operations' | 'marketplace' | 'public';
  role: string;
  roleOdia: string;
  name: string;
  destination: string;
  badge: string;
  description: string;
  isPublic?: boolean;
}

const TEST_PERSONAS: TestPersona[] = [
  // --- Group 1: Field Operations & Governance (B2G) ---
  {
    username: 'sunita.soren',
    category: 'operations',
    role: 'COLLECTOR',
    roleOdia: 'ସଂଗ୍ରାହକ',
    name: 'Sunita Soren',
    badge: 'Gatherer',
    destination: '/collector',
    description: 'Badagaon village · Offline digital scale & voice receipts',
  },
  {
    username: 'sumitra.marndi',
    category: 'operations',
    role: 'SHG_FACILITATOR',
    roleOdia: 'ଦଳ ସଂଯୋଜକ',
    name: 'Sumitra Marndi',
    badge: 'SHG Lead',
    destination: '/facilitator',
    description: 'Maa Mangala SHG · Village aggregations & member ledger',
  },
  {
    username: 'manager.mohanty',
    category: 'operations',
    role: 'COLLECTION_MANAGER',
    roleOdia: 'ସଂଗ୍ରହ ପରିଚାଳକ',
    name: 'R. K. Mohanty',
    badge: 'VPC Desk',
    destination: '/collection',
    description: 'Karanjia Center · Gross-minus-tare scale & waybills',
  },
  {
    username: 'sdas.baripada',
    category: 'operations',
    role: 'WAREHOUSE_MANAGER',
    roleOdia: 'ଗୋଦାମ ପରିଚାଳକ',
    name: 'S. Das',
    badge: 'Depôt Custodian',
    destination: '/inventory',
    description: 'Baripada Central Depôt · Reweighing & moisture loss triage',
  },
  {
    username: 'patnaik.dpo',
    category: 'operations',
    role: 'SUPERVISOR_ADMIN',
    roleOdia: 'ଜିଲ୍ଲା ଅଧିକାରୀ',
    name: 'A. Patnaik (DPO)',
    badge: 'District Admin',
    destination: '/institutional',
    description: 'Forest District DPO · B2G governance & statutory oversight',
  },
  {
    username: 'finance.comptroller',
    category: 'operations',
    role: 'SUPERVISOR_ADMIN',
    roleOdia: 'ଆର୍ଥିକ ନିୟନ୍ତ୍ରକ',
    name: 'State Treasury Comptroller',
    badge: 'Finance & BI',
    destination: '/revenue',
    description: 'State Treasury · Revenue reconciliation & audit dossiers',
  },

  // --- Group 2: Commercial Value Chain & Marketplace (B2B) ---
  {
    username: 'dabur.buyer',
    category: 'marketplace',
    role: 'SUPERVISOR_ADMIN',
    roleOdia: 'ପାଇକାରୀ କ୍ରେତା',
    name: 'Dabur India Procurement',
    badge: 'B2B Wholesale',
    destination: '/trade',
    description: 'Commercial buyer · Bulk lots, RFQ bidding & purchase orders',
  },
  {
    username: 'koraput.processor',
    category: 'marketplace',
    role: 'WAREHOUSE_MANAGER',
    roleOdia: 'ପ୍ରକ୍ରିୟାକରଣ କେନ୍ଦ୍ର',
    name: 'Koraput Deseeding Facility',
    badge: 'Processor',
    destination: '/processing',
    description: 'Processing complex · Milling jobs & yield reconciliation',
  },
  {
    username: 'utkal.freight',
    category: 'marketplace',
    role: 'COLLECTION_MANAGER',
    roleOdia: 'ପରିବହନକାରୀ',
    name: 'Utkal Freight Carrier',
    badge: 'Logistics',
    destination: '/logistics',
    description: 'Fleet coordinator · Transit manifests & delivery proofs',
  },
  {
    username: 'utkalika.retail',
    category: 'marketplace',
    role: 'SUPERVISOR_ADMIN',
    roleOdia: 'ଖୁଚୁରା ଅଂଶୀଦାର',
    name: 'Utkalika Handloom & Crafts',
    badge: 'Retail Partner',
    destination: '/distribution',
    description: 'Partner network · Packaging distribution & sales channels',
  },

  // --- Group 3: Public Consumer & Verification Surfaces ---
  {
    username: 'store.shopper',
    category: 'public',
    role: 'PUBLIC_SHOPPER',
    roleOdia: 'ସର୍ବସାଧାରଣ ବିପଣୀ',
    name: 'Consumer Storefront',
    badge: 'Forest Store',
    destination: '/store',
    description: 'Retail buyer · Direct orders of wild honey & packaged MFP',
    isPublic: true,
  },
  {
    username: 'public.verifier',
    category: 'public',
    role: 'PUBLIC_VERIFIER',
    roleOdia: 'ସର୍ବସାଧାରଣ ଯାଞ୍ଚ',
    name: 'Public Batch Verifier',
    badge: 'Traceability',
    destination: '/verify',
    description: 'Consumer / Auditor · Cryptographic batch QR verification',
    isPublic: true,
  },
];

const CATEGORY_META = {
  operations: {
    label: 'Operations',
    badge: 'border-forest/15 bg-forest/10 text-forest',
    avatar: 'border-forest/15 bg-forest/10 text-forest',
  },
  marketplace: {
    label: 'Marketplace',
    badge: 'border-terracotta/20 bg-terracotta/10 text-terracotta-deep',
    avatar: 'border-terracotta/20 bg-terracotta/10 text-terracotta-deep',
  },
  public: {
    label: 'Public',
    badge: 'border-info/20 bg-info/10 text-info',
    avatar: 'border-info/20 bg-info/10 text-info',
  },
} as const;

function getInitials(name: string) {
  return name
    .replace(/\(.*?\)/g, '')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function LoginPage() {
  const router = useRouter();

  // Prototype Evaluation: Demo personas and default credentials are permanently visible
  const [username, setUsername] = useState('patnaik.dpo');
  const [password, setPassword] = useState('Test@Pass123');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const showDemoPersonas = true;
  const [showPersonaDrawer, setShowPersonaDrawer] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'operations' | 'marketplace' | 'public'>('all');

  const filteredPersonas = selectedCategory === 'all'
    ? TEST_PERSONAS
    : TEST_PERSONAS.filter((p) => p.category === selectedCategory);

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const reason = params.get('reason');
      if (reason === 'timeout') {
        setInfoMessage('Your session timed out due to inactivity. Please sign in again.');
      } else if (reason === 'loggedout') {
        setInfoMessage('You have successfully logged out of the Samagna ledger.');
      }
    }
  }, []);

  const handleLogin = async (overrideUser?: string, overridePass?: string, overrideDest?: string) => {
    setLoading(true);
    setErrorMessage(null);
    setInfoMessage(null);

    const userToAuth = (overrideUser || username).trim();
    const passToAuth = overridePass || password;

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: userToAuth, password: passToAuth }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMessage(data?.message || 'Invalid username or password. Check credentials and retry.');
        setLoading(false);
        return;
      }

      // Check for optional safe redirect query parameter
      const searchParams =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search)
          : null;
      const redirectParam = searchParams?.get('redirect');

      // Determine final destination with strict open-redirect and role-boundary validation
      const dest = getSafeRedirectDestination(
        overrideDest || redirectParam,
        data.user.role
      );

      // Navigate with full session cookie propagation
      window.location.href = dest;
    } catch {
      setErrorMessage('Network connection failure. Local offline ledger remains available.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F2E7] text-ink selection:bg-accent selection:text-white font-sans antialiased lg:grid lg:grid-cols-[1.02fr_1fr]">
      {/* ---------------------------------------------------------------
          BRAND PANEL — desktop only
      ---------------------------------------------------------------- */}
      <aside className="relative hidden lg:flex lg:sticky lg:top-0 lg:h-screen flex-col justify-between overflow-hidden bg-canopy-deep px-10 py-9 xl:px-14 xl:py-12 text-warm-white">
        <Image
          src="/images/hero-sal-canopy.jpg"
          alt="Dense sal forest canopy in Odisha"
          fill
          priority
          sizes="50vw"
          className="object-cover object-center opacity-35"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(165deg, rgba(13,23,10,0.72) 0%, rgba(21,36,16,0.86) 52%, rgba(13,23,10,0.97) 100%)',
          }}
        />
        <div className="absolute -left-20 top-1/3 h-72 w-72 rounded-full bg-terracotta/10 blur-3xl" aria-hidden="true" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link href="/" className="focus:outline-2 focus:outline-terracotta rounded-lg">
            <SamagnaLogo variant="dark" size="md" showTagline />
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-cream/90 backdrop-blur-sm">
            <ShieldCheck size={12} className="text-terracotta" />
            Government-grade pilot
          </span>
        </div>

        <div className="relative z-10 max-w-lg">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-cream/80">
            <Leaf size={12} className="text-terracotta" />
            Odisha MFP value chain
          </span>
          <h2 className="mt-5 font-serif text-[2.65rem] xl:text-[3.15rem] font-normal leading-[1.06] tracking-[-0.025em] text-warm-white text-balance">
            A token of trust, from the forest floor to the market.
          </h2>
          <p className="mt-5 max-w-md text-[13.5px] leading-relaxed text-cream/75">
            One verified ledger for tribal gatherers, collection centres, depôts, processors and buyers —
            with statutory MSP protection at every handover.
          </p>

          <ul className="mt-7 space-y-3">
            {[
              { icon: BadgeCheck, title: 'Direct benefit transfer', copy: '100% MSP reaches the primary collector, zero deductions.' },
              { icon: ShieldCheck, title: 'Traceable custody', copy: 'QR-tagged sacks and signed weighment receipts end to end.' },
              { icon: Sparkles, title: 'Offline-first field tools', copy: 'Records sync automatically when the network returns.' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-terracotta">
                    <Icon size={15} />
                  </span>
                  <div>
                    <p className="text-[12.5px] font-semibold text-warm-white">{item.title}</p>
                    <p className="mt-0.5 text-[11.5px] leading-relaxed text-cream/70">{item.copy}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative z-10">
          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
            {[
              { value: '1.4M+', label: 'Gatherers' },
              { value: '17', label: 'MFP species' },
              { value: '100%', label: 'MSP payout' },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="font-serif text-xl xl:text-2xl text-warm-white">{stat.value}</p>
                <p className="mt-0.5 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-cream/70">{stat.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[10px] leading-relaxed text-cream/65">
            Independent demonstrator · Rates, payouts and identity checks are simulated for evaluation.
          </p>
        </div>
      </aside>

      {/* ---------------------------------------------------------------
          AUTHENTICATION PANEL
      ---------------------------------------------------------------- */}
      <main className="relative flex min-h-screen flex-col">
        {/* Mobile / compact header */}
        <header className="flex items-center justify-between gap-3 border-b border-rule/60 bg-warm-white/70 px-4 py-3 backdrop-blur-md sm:px-6 lg:hidden">
          <Link href="/" className="rounded-lg focus:outline-2 focus:outline-accent">
            <SamagnaLogo variant="forest" size="sm" showTagline />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-rule/80 bg-white/70 px-3 py-1.5 text-[11px] font-semibold text-forest transition-colors hover:bg-white"
          >
            <ArrowLeft size={12} />
            Home
          </Link>
        </header>

        <div className="mx-auto flex w-full max-w-[590px] flex-1 flex-col px-4 pb-4 pt-7 sm:px-7 sm:pt-9 lg:px-10 lg:pt-10">
          <div className="hidden items-center justify-between lg:flex">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-forest/15 bg-forest/5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-forest">
              <ShieldCheck size={12} />
              Certified access gateway
            </span>
            <span className="text-[11px] font-medium text-ink-muted">
              Portal <span className="text-forest">v2.0</span>
            </span>
          </div>

          <div className="mt-5 lg:mt-7">
            <h1 className="font-serif text-[2rem] leading-[1.1] tracking-[-0.02em] text-ink sm:text-[2.4rem]">
              Ledger Sign In
            </h1>
            <p className="mt-2 max-w-md text-[13px] leading-relaxed text-ink-muted">
              Enter personnel credentials, or pick any of the 12 verified platform personas below for
              one-click evaluation.
            </p>
          </div>

          {infoMessage && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-forest/20 bg-forest/5 p-3.5 text-forest">
              <ShieldCheck size={16} className="mt-0.5 shrink-0" />
              <p className="text-[12px] font-medium leading-relaxed">{infoMessage}</p>
            </div>
          )}

          {errorMessage && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger/5 p-3.5 text-danger">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <p className="text-[12px] font-medium leading-relaxed">{errorMessage}</p>
            </div>
          )}

          {/* Credential card */}
          <div className="mt-6 rounded-2xl border border-rule/70 bg-white/85 p-4 shadow-soft backdrop-blur sm:p-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleLogin();
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="login-username" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.07em] text-ink-muted">
                    Username <span className="font-odia normal-case tracking-normal text-ink-subtle">/ କର୍ମଚାରୀ ନାମ</span>
                  </label>
                  <div className="relative">
                    <input
                      id="login-username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      autoComplete="username"
                      placeholder="e.g. patnaik.dpo"
                      className="h-12 w-full rounded-xl border border-rule bg-white pl-10 pr-3 text-[13.5px] font-medium text-ink shadow-none transition-all placeholder:text-ink-subtle hover:border-forest/30 focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10"
                    />
                    <User size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.07em] text-ink-muted">
                    Password <span className="font-odia normal-case tracking-normal text-ink-subtle">/ ପାସୱାର୍ଡ</span>
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      className="h-12 w-full rounded-xl border border-rule bg-white pl-10 pr-11 text-[13.5px] font-medium text-ink shadow-none transition-all placeholder:text-ink-subtle hover:border-forest/30 focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10"
                    />
                    <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-cream/60 hover:text-forest focus:outline-2 focus:outline-accent"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={loading}
                className="w-full"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to Ledger</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </Button>

              <p className="flex items-center justify-center gap-1.5 text-center text-[10.5px] text-ink-subtle">
                <ShieldCheck size={11} className="text-success" />
                Demo credentials are pre-filled. No live government data is used.
              </p>
            </form>
          </div>

          {/* Persona drawer */}
          {showDemoPersonas && (
            <div className="mt-7 sm:mt-8">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-terracotta">
                    Evaluator access
                  </p>
                  <h2 className="mt-1 font-serif text-[1.35rem] leading-tight text-ink">
                    One-click personas
                    <span className="ml-2 inline-flex items-center rounded-full border border-rule/70 bg-white/70 px-2 py-0.5 align-middle text-[10px] font-sans font-semibold text-forest">
                      12 total
                    </span>
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPersonaDrawer(!showPersonaDrawer)}
                  className="shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold text-forest transition-colors hover:bg-forest/5"
                  aria-expanded={showPersonaDrawer}
                >
                  {showPersonaDrawer ? 'Hide ↑' : 'Show ↓'}
                </button>
              </div>

              {showPersonaDrawer && (
                <div className="mt-4 animate-in fade-in duration-150">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {(
                      [
                        { key: 'all', label: 'All Roles', count: 12 },
                        { key: 'operations', label: 'Operations', count: 6 },
                        { key: 'marketplace', label: 'Marketplace', count: 4 },
                        { key: 'public', label: 'Public', count: 2 },
                      ] as const
                    ).map((filter) => {
                      const active = selectedCategory === filter.key;
                      return (
                        <button
                          key={filter.key}
                          type="button"
                          onClick={() => setSelectedCategory(filter.key)}
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-all ${
                            active
                              ? 'border-forest bg-forest text-white shadow-subtle'
                              : 'border-rule/80 bg-white/70 text-ink-muted hover:border-forest/30 hover:text-forest'
                          }`}
                        >
                          {filter.label}
                          <span className={`text-[9.5px] font-bold ${active ? 'text-cream/70' : 'text-ink-subtle'}`}>
                            {filter.count}
                          </span>
                        </button>
                      );
                    })}
                    <span className="ml-auto hidden shrink-0 items-center gap-1 rounded-full bg-bg-sunken/70 px-2.5 py-1 text-[10px] font-mono text-ink-muted xl:inline-flex">
                      Test@Pass123
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {filteredPersonas.map((p) => {
                      const meta = CATEGORY_META[p.category];
                      return (
                        <button
                          key={p.username}
                          type="button"
                          onClick={() => {
                            if (p.isPublic) {
                              router.push(p.destination);
                            } else {
                              setUsername(p.username);
                              setPassword('Test@Pass123');
                              handleLogin(p.username, 'Test@Pass123', p.destination);
                            }
                          }}
                          className="group relative flex w-full flex-col rounded-xl border border-rule/70 bg-white/80 p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-forest/25 hover:bg-white hover:shadow-lift focus:outline-2 focus:outline-accent focus:outline-offset-1"
                          title={`${p.name} · @${p.username}`}
                        >
                          <div className="flex items-start gap-2.5">
                            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-[10px] font-bold ${meta.avatar}`}>
                              {getInitials(p.name)}
                            </span>
                            <div className="min-w-0 flex-1">
                              <span
                                className="block truncate text-[12.5px] font-semibold text-ink transition-colors group-hover:text-forest"
                                title={p.name}
                              >
                                {p.name}
                              </span>
                              <div className="mt-1 flex items-center gap-1.5 overflow-hidden">
                                <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-semibold ${meta.badge}`}>
                                  {p.badge}
                                </span>
                                <span className="truncate font-odia text-[10px] leading-none text-ink-muted">{p.roleOdia}</span>
                              </div>
                            </div>
                          </div>

                          <p className="mt-2.5 line-clamp-2 text-[11px] leading-relaxed text-ink-muted">
                            {p.description}
                          </p>

                          <span className="mt-2.5 flex items-center justify-between border-t border-rule/50 pt-2 text-[10.5px] font-semibold text-forest">
                            <span className="inline-flex items-center gap-1">
                              {p.category === 'operations' ? 'Launch workspace' : p.category === 'marketplace' ? 'Launch trade desk' : 'Open surface'}
                            </span>
                            <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Footer */}
          <footer className="mt-auto pt-8 text-center">
            <p className="text-[11px] font-semibold text-ink">
              Tribal Development Co-operative Corporation of Odisha (COOP)
            </p>
            <p className="mt-1 text-[10px] text-ink-subtle">
              MSP Scheme Traceability Infrastructure · Forest District
            </p>
            <Link
              href="/"
              className="mt-3 inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-forest transition-colors hover:text-forest-hover"
            >
              <ArrowLeft size={11} />
              Return to public homepage
            </Link>
          </footer>
        </div>
      </main>
    </div>
  );
}
