'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BarChart3,
  ClipboardList,
  HelpCircle,
  IndianRupee,
  Leaf,
  MapPin,
  Menu,
  Minus,
  PackageCheck,
  PlusCircle,
  Search,
  Sparkles,
  TrendingUp,
  User,
  UsersRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import { SamagnaLogo } from '@/components/ui/SamagnaLogo';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Toast, ToastContainer } from '@/components/ui/Toast';

type CommunitySection = 'records' | 'profile' | 'orders' | 'shg' | 'support';
type InterfaceMode = 'standard' | 'easy';

interface CommunityBatchRecord {
  id: string;
  batchCode: string;
  produce: string;
  collectorName: string;
  shgName: string;
  district: string;
  centre: string;
  weightKg: number;
  ratePerKg: number;
  status: 'Verified' | 'In Transit' | 'Settled' | 'Pending Check';
  recordedAt: string;
}

interface MarketPriceItem {
  id: string;
  name: string;
  odiaName: string;
  mspPerKg: number;
  marketAvgPerKg: number;
  unit: string;
  gradeNote: string;
  trend: 'up' | 'stable';
}

const INITIAL_RECORDS: CommunityBatchRecord[] = [
  {
    id: 'rec-1',
    batchCode: 'OD-KND-4012',
    produce: 'Wild Forest Honey',
    collectorName: 'Sita Majhi',
    shgName: 'Maa Tarini SHG',
    district: 'Kandhamal',
    centre: 'Phulbani Collection Centre',
    weightKg: 42.5,
    ratePerKg: 320,
    status: 'Settled',
    recordedAt: 'Today, 09:40 AM',
  },
  {
    id: 'rec-2',
    batchCode: 'OD-KPT-4019',
    produce: 'Sal Seeds (Cleaned)',
    collectorName: 'Ramesh Sabar',
    shgName: 'Banadurga SHG',
    district: 'Koraput',
    centre: 'Jeypore Procurement Hub',
    weightKg: 118.0,
    ratePerKg: 45,
    status: 'Verified',
    recordedAt: 'Today, 11:15 AM',
  },
  {
    id: 'rec-3',
    batchCode: 'OD-SNG-4024',
    produce: 'Mahua Flower (Dried)',
    collectorName: 'Laxmi Munda',
    shgName: 'Prakruti Mahila Sangha',
    district: 'Sundargarh',
    centre: 'Bonai Forest Depot',
    weightKg: 86.0,
    ratePerKg: 58,
    status: 'In Transit',
    recordedAt: 'Yesterday, 04:20 PM',
  },
  {
    id: 'rec-4',
    batchCode: 'OD-KJR-4031',
    produce: 'Deseeded Tamarind',
    collectorName: 'Budhia Naik',
    shgName: 'Sabuja Sathi SHG',
    district: 'Keonjhar',
    centre: 'Ghatagaon Centre',
    weightKg: 64.0,
    ratePerKg: 92,
    status: 'Pending Check',
    recordedAt: 'Yesterday, 02:05 PM',
  },
  {
    id: 'rec-5',
    batchCode: 'OD-RYG-4038',
    produce: 'Stick Lac',
    collectorName: 'Kamala Kondh',
    shgName: 'Niyamgiri Van SHG',
    district: 'Rayagada',
    centre: 'Bissamcuttack Hub',
    weightKg: 35.0,
    ratePerKg: 275,
    status: 'Settled',
    recordedAt: 'Yesterday, 11:30 AM',
  },
  {
    id: 'rec-6',
    batchCode: 'OD-KLH-4045',
    produce: 'Amla (Dried)',
    collectorName: 'Bhimsen Majhi',
    shgName: 'Lanjigarh Forest Producers',
    district: 'Kalahandi',
    centre: 'Bhawanipatna Centre',
    weightKg: 94.0,
    ratePerKg: 65,
    status: 'Verified',
    recordedAt: '2 days ago, 03:45 PM',
  },
  {
    id: 'rec-7',
    batchCode: 'OD-MLK-4051',
    produce: 'Wild Forest Honey',
    collectorName: 'Parbati Kirsani',
    shgName: 'Chitrakonda Mahila SHG',
    district: 'Malkangiri',
    centre: 'Balimela Collection Point',
    weightKg: 28.5,
    ratePerKg: 320,
    status: 'Settled',
    recordedAt: '2 days ago, 10:15 AM',
  },
  {
    id: 'rec-8',
    batchCode: 'OD-KND-4059',
    produce: 'Mahua Flower (Dried)',
    collectorName: 'Raghunath Pradhan',
    shgName: 'Kandhamal Van Samiti',
    district: 'Kandhamal',
    centre: 'G. Udayagiri Centre',
    weightKg: 132.0,
    ratePerKg: 58,
    status: 'Verified',
    recordedAt: '3 days ago, 01:20 PM',
  },
];

const MARKET_PRICES: MarketPriceItem[] = [
  {
    id: 'honey',
    name: 'Wild Forest Honey',
    odiaName: 'ଜଙ୍ଗଲୀ ମହୁ',
    mspPerKg: 320,
    marketAvgPerKg: 345,
    unit: 'kg',
    gradeNote: 'Moisture < 20%, filtered',
    trend: 'up',
  },
  {
    id: 'sal',
    name: 'Sal Seeds',
    odiaName: 'ଶାଳ ମଞ୍ଜି',
    mspPerKg: 45,
    marketAvgPerKg: 48,
    unit: 'kg',
    gradeNote: 'Sun-dried, decorticated',
    trend: 'stable',
  },
  {
    id: 'mahua',
    name: 'Mahua Flower (Dried)',
    odiaName: 'ମହୁଲ ଫୁଲ',
    mspPerKg: 58,
    marketAvgPerKg: 62,
    unit: 'kg',
    gradeNote: 'Clean, moisture < 12%',
    trend: 'up',
  },
  {
    id: 'tamarind',
    name: 'Deseeded Tamarind',
    odiaName: 'ତେନ୍ତୁଳି',
    mspPerKg: 92,
    marketAvgPerKg: 98,
    unit: 'kg',
    gradeNote: 'Fibre-free, Grade A',
    trend: 'up',
  },
  {
    id: 'lac',
    name: 'Stick Lac',
    odiaName: 'ଲାଖ',
    mspPerKg: 275,
    marketAvgPerKg: 290,
    unit: 'kg',
    gradeNote: 'Dry Kusumi / Rangeeni',
    trend: 'stable',
  },
  {
    id: 'amla',
    name: 'Amla (Dried)',
    odiaName: 'ଅଁଳା',
    mspPerKg: 65,
    marketAvgPerKg: 70,
    unit: 'kg',
    gradeNote: 'Desiccated, spotless',
    trend: 'stable',
  },
];

const ODISHA_DISTRICTS = [
  'Kandhamal',
  'Koraput',
  'Sundargarh',
  'Keonjhar',
  'Rayagada',
  'Kalahandi',
  'Malkangiri',
  'Nabarangpur',
  'Gajapati',
  'Sambalpur',
];

const NAV_ITEMS: { id: CommunitySection; label: string; icon: LucideIcon }[] = [
  { id: 'records', label: 'Community Hub', icon: ClipboardList },
  { id: 'orders', label: 'Orders & Dispatch', icon: PackageCheck },
  { id: 'shg', label: 'SHG & Payments', icon: UsersRound },
  { id: 'profile', label: 'Profile & Mode', icon: User },
  { id: 'support', label: 'Help & Support', icon: HelpCircle },
];

const FIELD_CLASS =
  'w-full min-h-[40px] px-3 py-2 text-sm rounded-lg border border-soft-border bg-white text-forest focus:outline-none focus:ring-2 focus:ring-terracotta/40';

function statusVariant(status: CommunityBatchRecord['status']): 'success' | 'warning' | 'info' | 'neutral' {
  switch (status) {
    case 'Settled':
      return 'success';
    case 'Verified':
      return 'info';
    case 'In Transit':
      return 'warning';
    default:
      return 'neutral';
  }
}

export function CommunityPortalView() {
  const [activeSection, setActiveSection] = useState<CommunitySection>('records');
  const [mode, setMode] = useState<InterfaceMode>('standard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [records, setRecords] = useState<CommunityBatchRecord[]>(INITIAL_RECORDS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('All Districts');
  const [showRecordModal, setShowRecordModal] = useState(false);

  // New collection form state
  const [formProduce, setFormProduce] = useState(MARKET_PRICES[0].name);
  const [formCollector, setFormCollector] = useState('');
  const [formShg, setFormShg] = useState('Maa Tarini SHG');
  const [formDistrict, setFormDistrict] = useState('Kandhamal');
  const [formCentre, setFormCentre] = useState('Phulbani Collection Centre');
  const [formWeight, setFormWeight] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!showRecordModal && !mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowRecordModal(false);
        setMobileMenuOpen(false);
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [showRecordModal, mobileMenuOpen]);

  useEffect(
    () => () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    },
    []
  );

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 4000);
  };

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const matchesDistrict =
        selectedDistrict === 'All Districts' || r.district === selectedDistrict;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        r.batchCode.toLowerCase().includes(q) ||
        r.produce.toLowerCase().includes(q) ||
        r.collectorName.toLowerCase().includes(q) ||
        r.shgName.toLowerCase().includes(q);
      return matchesDistrict && matchesQuery;
    });
  }, [records, searchQuery, selectedDistrict]);

  const totals = useMemo(() => {
    const totalKg = records.reduce((acc, r) => acc + r.weightKg, 0);
    const totalValue = records.reduce((acc, r) => acc + r.weightKg * r.ratePerKg, 0);
    const settledCount = records.filter((r) => r.status === 'Settled' || r.status === 'Verified').length;
    const uniqueShgs = new Set(records.map((r) => r.shgName)).size;
    return { totalKg, totalValue, settledCount, uniqueShgs };
  }, [records]);

  const analyticsByProduce = useMemo(() => {
    const map = new Map<string, number>();
    records.forEach((r) => {
      map.set(r.produce, (map.get(r.produce) ?? 0) + r.weightKg);
    });
    const maxVal = Math.max(...Array.from(map.values()), 1);
    return Array.from(map.entries()).map(([name, kg]) => ({
      name,
      kg,
      pct: Math.round((kg / maxVal) * 100),
    }));
  }, [records]);

  const previewWeight = parseFloat(formWeight);
  const previewPayout =
    Number.isFinite(previewWeight) && previewWeight > 0
      ? Math.round(
          previewWeight *
            (MARKET_PRICES.find((p) => p.name === formProduce) ?? MARKET_PRICES[0]).mspPerKg
        )
      : null;

  const handleRecordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const weight = parseFloat(formWeight);
    if (!formCollector.trim() || Number.isNaN(weight) || weight <= 0) return;

    const priceItem = MARKET_PRICES.find((p) => p.name === formProduce) ?? MARKET_PRICES[0];
    const newRecord: CommunityBatchRecord = {
      id: `rec-${Date.now()}`,
      batchCode: `OD-${formDistrict.slice(0, 3).toUpperCase()}-${Math.floor(4050 + Math.random() * 900)}`,
      produce: formProduce,
      collectorName: formCollector.trim(),
      shgName: formShg.trim() || 'Community SHG',
      district: formDistrict,
      centre: formCentre.trim() || `${formDistrict} Collection Centre`,
      weightKg: weight,
      ratePerKg: priceItem.mspPerKg,
      status: 'Pending Check',
      recordedAt: 'Just now',
    };

    setRecords((prev) => [newRecord, ...prev]);
    setFormCollector('');
    setFormWeight('');
    setShowRecordModal(false);
    showToast(`Batch ${newRecord.batchCode} recorded — ${weight} kg ${formProduce}.`);
  };

  return (
    <div className="min-h-screen bg-cream text-forest flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-forest text-cream border-r border-white/10">
        <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
          <Link href="/" className="flex items-center gap-2.5">
            <SamagnaLogo size="sm" />
          </Link>
        </div>

        <div className="px-4 py-3">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-widest text-cream/50 mb-2">
            Community Portal
          </p>
          <nav aria-label="Community portal sections" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 min-h-[44px] rounded-xl text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-terracotta ${
                    active
                      ? 'bg-terracotta text-warm-white shadow-subtle'
                      : 'text-cream/80 hover:bg-white/10 hover:text-warm-white'
                  }`}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto p-4 border-t border-white/10 space-y-3">
          <div className="rounded-xl bg-white/5 p-3 border border-white/10">
            <div className="flex items-center justify-between text-xs text-cream/80 mb-1.5">
              <span className="font-medium">Interface Mode</span>
              <span className="text-terracotta font-semibold uppercase">{mode}</span>
            </div>
            <button
              type="button"
              onClick={() => setMode((m) => (m === 'standard' ? 'easy' : 'standard'))}
              aria-pressed={mode === 'easy'}
              className="w-full text-xs min-h-[36px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-cream transition-colors focus-visible:outline-2 focus-visible:outline-terracotta"
            >
              Switch to {mode === 'standard' ? 'Easy Mode' : 'Standard Mode'}
            </button>
          </div>
          <Link
            href="/"
            className="flex items-center gap-2 text-xs text-cream/70 hover:text-warm-white px-2 min-h-[40px]"
          >
            <ArrowLeft size={14} />
            <span>Back to Samagna Home</span>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-warm-white/90 backdrop-blur-md border-b border-soft-border px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden inline-flex items-center justify-center h-11 w-11 shrink-0 rounded-lg border border-soft-border text-forest hover:bg-cream"
              aria-label="Open menu"
              aria-expanded={mobileMenuOpen}
            >
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-lg sm:text-2xl font-normal text-forest whitespace-nowrap">
                  Community Portal
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <Leaf size={12} /> All Odisha
                </span>
              </div>
              <p className="hidden sm:block text-xs sm:text-sm text-charcoal truncate">
                For forest produce collectors &amp; SHGs — record harvests, check MSP rates, and track settlements.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMode((m) => (m === 'standard' ? 'easy' : 'standard'))}
              aria-pressed={mode === 'easy'}
              className="hidden sm:inline-flex"
            >
              <Sparkles size={14} className="mr-1.5 text-terracotta" />
              {mode === 'easy' ? 'Easy Mode On' : 'Easy Mode'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMode((m) => (m === 'standard' ? 'easy' : 'standard'))}
              aria-pressed={mode === 'easy'}
              aria-label={mode === 'easy' ? 'Switch to standard mode' : 'Switch to easy mode'}
              className="sm:hidden px-2.5"
            >
              <Sparkles size={15} className="text-terracotta" />
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowRecordModal(true)}
              aria-label="Record produce"
              className="px-2.5 sm:px-3"
            >
              <PlusCircle size={15} className="sm:mr-1.5" />
              <span className="hidden sm:inline">Record Produce</span>
            </Button>
          </div>
        </header>

        {/* Toast Notification */}
        <ToastContainer>
          {toastMessage && (
            <Toast
              variant="success"
              title={toastMessage}
              onClose={() => setToastMessage(null)}
              className="mx-4 mb-16 sm:mb-0"
            />
          )}
        </ToastContainer>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 space-y-6 pb-24 lg:pb-10">
          {activeSection === 'records' && (
            <>
              {/* Summary KPIs */}
              <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                <Card className="group relative overflow-hidden p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[11px] sm:text-xs font-semibold text-charcoal uppercase tracking-[0.08em]">
                      Total Produce Recorded
                    </p>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-forest/15 bg-forest/10 text-forest transition-colors group-hover:bg-forest group-hover:text-white">
                      <TrendingUp size={14} />
                    </span>
                  </div>
                  <p className="mt-2 font-serif text-2xl sm:text-[1.7rem] leading-none text-forest">
                    {totals.totalKg.toFixed(1)} <span className="text-base text-forest/60">kg</span>
                  </p>
                  <p className="mt-1.5 text-[11px] sm:text-xs text-charcoal">{records.length} active batches</p>
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-forest/0 via-forest/40 to-forest/0" aria-hidden="true" />
                </Card>
                <Card className="group relative overflow-hidden p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[11px] sm:text-xs font-semibold text-charcoal uppercase tracking-[0.08em]">
                      Estimated MSP Value
                    </p>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-terracotta/20 bg-terracotta/10 text-terracotta-deep transition-colors group-hover:bg-terracotta-deep group-hover:text-white">
                      <IndianRupee size={14} />
                    </span>
                  </div>
                  <p className="mt-2 font-serif text-2xl sm:text-[1.7rem] leading-none text-forest">
                    ₹{totals.totalValue.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-1.5 text-[11px] sm:text-xs font-medium text-emerald-700">
                    100% direct-to-account
                  </p>
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-terracotta/0 via-terracotta/40 to-terracotta/0" aria-hidden="true" />
                </Card>
                <Card className="group relative overflow-hidden p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[11px] sm:text-xs font-semibold text-charcoal uppercase tracking-[0.08em]">
                      Verified / Settled
                    </p>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-700/15 bg-emerald-700/10 text-emerald-700 transition-colors group-hover:bg-emerald-700 group-hover:text-white">
                      <PackageCheck size={14} />
                    </span>
                  </div>
                  <p className="mt-2 font-serif text-2xl sm:text-[1.7rem] leading-none text-forest">{totals.settledCount}</p>
                  <p className="mt-1.5 text-[11px] sm:text-xs text-charcoal">Quality &amp; weight confirmed</p>
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-emerald-700/0 via-emerald-700/30 to-emerald-700/0" aria-hidden="true" />
                </Card>
                <Card className="group relative overflow-hidden p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[11px] sm:text-xs font-semibold text-charcoal uppercase tracking-[0.08em]">
                      Participating SHGs
                    </p>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-forest/15 bg-forest/10 text-forest transition-colors group-hover:bg-forest group-hover:text-white">
                      <UsersRound size={14} />
                    </span>
                  </div>
                  <p className="mt-2 font-serif text-2xl sm:text-[1.7rem] leading-none text-forest">{totals.uniqueShgs}</p>
                  <p className="mt-1.5 text-[11px] sm:text-xs text-charcoal">Across Odisha forest districts</p>
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-forest/0 via-forest/40 to-forest/0" aria-hidden="true" />
                </Card>
              </section>

              {/* Quick Actions Strip */}
              <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => setShowRecordModal(true)}
                  className="flex items-center gap-2.5 p-3.5 min-h-[56px] rounded-xl bg-terracotta text-warm-white font-medium text-sm hover:opacity-95 transition-opacity text-left focus-visible:outline-2 focus-visible:outline-terracotta focus-visible:outline-offset-2"
                >
                  <PlusCircle size={18} className="shrink-0" />
                  <span>Record New Harvest</span>
                </button>
                <button
                  type="button"
                  onClick={() => document.getElementById('msp-rates-section')?.scrollIntoView({ behavior: 'smooth' })}
                  className="flex items-center gap-2.5 p-3.5 min-h-[56px] rounded-xl bg-warm-white border border-soft-border text-forest font-medium text-sm hover:bg-cream transition-colors text-left focus-visible:outline-2 focus-visible:outline-terracotta"
                >
                  <IndianRupee size={18} className="text-terracotta shrink-0" />
                  <span>Check MSP Rates</span>
                </button>
                <button
                  type="button"
                  onClick={() => document.getElementById('batch-tracking-section')?.scrollIntoView({ behavior: 'smooth' })}
                  className="flex items-center gap-2.5 p-3.5 min-h-[56px] rounded-xl bg-warm-white border border-soft-border text-forest font-medium text-sm hover:bg-cream transition-colors text-left focus-visible:outline-2 focus-visible:outline-terracotta"
                >
                  <PackageCheck size={18} className="text-emerald-700 shrink-0" />
                  <span>Track My Batches</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('shg')}
                  className="flex items-center gap-2.5 p-3.5 min-h-[56px] rounded-xl bg-warm-white border border-soft-border text-forest font-medium text-sm hover:bg-cream transition-colors text-left focus-visible:outline-2 focus-visible:outline-terracotta"
                >
                  <UsersRound size={18} className="text-forest shrink-0" />
                  <span>SHG Settlements</span>
                </button>
              </section>

              {/* Batch Tracking */}
              <section id="batch-tracking-section" className="space-y-3 scroll-mt-20">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-xl text-forest">Recent Community Batches</h2>
                    <p className="text-xs text-charcoal">
                      Live weighment, verification, and settlement status
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
                    <div className="relative w-full sm:w-64">
                      <label htmlFor="community-batch-search" className="sr-only">
                        Search community batches
                      </label>
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-charcoal" />
                      <input
                        id="community-batch-search"
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search batch, produce, SHG..."
                        aria-label="Search community batches"
                        className="w-full min-h-[40px] pl-8 pr-3 py-1.5 text-sm rounded-lg border border-soft-border bg-warm-white text-forest focus:outline-none focus:ring-2 focus:ring-terracotta/40"
                      />
                    </div>
                    <label htmlFor="community-district-filter" className="sr-only">
                      Filter by district
                    </label>
                    <select
                      id="community-district-filter"
                      value={selectedDistrict}
                      onChange={(e) => setSelectedDistrict(e.target.value)}
                      aria-label="Filter by district"
                      className="w-full sm:w-auto min-h-[40px] px-3 py-1.5 text-sm rounded-lg border border-soft-border bg-warm-white text-forest focus:outline-none focus:ring-2 focus:ring-terracotta/40"
                    >
                      <option value="All Districts">All Districts</option>
                      {ODISHA_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <Card className="overflow-hidden bg-warm-white border border-soft-border" padding="none">
                  {/* Desktop table */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left text-sm">
                      <thead className="bg-cream/70 border-b border-soft-border text-xs uppercase text-charcoal">
                        <tr>
                          <th scope="col" className="px-4 py-3 font-semibold">Batch</th>
                          <th scope="col" className="px-4 py-3 font-semibold">Produce</th>
                          <th scope="col" className="px-4 py-3 font-semibold">Collector / SHG</th>
                          {mode === 'standard' && (
                            <th scope="col" className="px-4 py-3 font-semibold">District &amp; Centre</th>
                          )}
                          <th scope="col" className="px-4 py-3 font-semibold text-right">Weight</th>
                          <th scope="col" className="px-4 py-3 font-semibold text-right">MSP Value</th>
                          <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-soft-border">
                        {filteredRecords.map((rec) => (
                          <tr key={rec.id} className="hover:bg-cream/40 transition-colors">
                            <td className="px-4 py-3 font-mono text-xs font-semibold text-forest">
                              {rec.batchCode}
                              <div className="font-sans font-normal text-[11px] text-charcoal">
                                {rec.recordedAt}
                              </div>
                            </td>
                            <td className="px-4 py-3 font-medium text-forest">{rec.produce}</td>
                            <td className="px-4 py-3">
                              <div className="font-medium text-forest">{rec.collectorName}</div>
                              <div className="text-xs text-charcoal">{rec.shgName}</div>
                            </td>
                            {mode === 'standard' && (
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-1 text-forest">
                                  <MapPin size={12} className="text-terracotta shrink-0" />
                                  <span>{rec.district}</span>
                                </div>
                                <div className="text-xs text-charcoal">{rec.centre}</div>
                              </td>
                            )}
                            <td className="px-4 py-3 text-right font-medium tabular-nums">
                              {rec.weightKg.toFixed(1)} kg
                            </td>
                            <td className="px-4 py-3 text-right font-medium tabular-nums">
                              ₹{(rec.weightKg * rec.ratePerKg).toLocaleString('en-IN')}
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge variant={statusVariant(rec.status)}>{rec.status}</StatusBadge>
                            </td>
                          </tr>
                        ))}
                        {filteredRecords.length === 0 && (
                          <tr>
                            <td colSpan={mode === 'standard' ? 7 : 6} className="px-4 py-10 text-center text-sm text-charcoal">
                              <p>No matching community batches found.</p>
                              <button
                                type="button"
                                onClick={() => {
                                  setSearchQuery('');
                                  setSelectedDistrict('All Districts');
                                }}
                                className="mt-2 text-xs font-semibold text-terracotta hover:text-terracotta-deep underline underline-offset-2"
                              >
                                Clear search and filters
                              </button>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile cards */}
                  <ul className="sm:hidden divide-y divide-soft-border">
                    {filteredRecords.map((rec) => (
                      <li key={rec.id} className="p-4 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-forest">{rec.batchCode}</span>
                          <StatusBadge variant={statusVariant(rec.status)}>{rec.status}</StatusBadge>
                        </div>
                        <p className="text-sm font-medium text-forest">{rec.produce}</p>
                        <div className="flex items-center justify-between gap-2 text-xs text-charcoal">
                          <span className="truncate">
                            {rec.collectorName} · {rec.shgName}
                          </span>
                          <span className="shrink-0 font-medium text-forest">{rec.weightKg.toFixed(1)} kg</span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 text-charcoal">
                            <MapPin size={12} className="text-terracotta shrink-0" />
                            {rec.district}
                          </span>
                          <span className="shrink-0 font-semibold text-forest tabular-nums">
                            ₹{(rec.weightKg * rec.ratePerKg).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <p className="text-[11px] text-charcoal/80">{rec.recordedAt}</p>
                      </li>
                    ))}
                    {filteredRecords.length === 0 && (
                      <li className="p-6 text-center text-sm text-charcoal">
                        <p>No matching community batches found.</p>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            setSelectedDistrict('All Districts');
                          }}
                          className="mt-2 text-xs font-semibold text-terracotta hover:text-terracotta-deep underline underline-offset-2"
                        >
                          Clear search and filters
                        </button>
                      </li>
                    )}
                  </ul>
                  <p className="hidden sm:block lg:hidden px-4 py-2 text-[11px] text-charcoal border-t border-soft-border bg-cream/50">
                    Swipe sideways to see all columns.
                  </p>
                </Card>
              </section>

              {/* Market & MSP Price Reference + Analytics */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <section id="msp-rates-section" className="xl:col-span-2 space-y-3 scroll-mt-20">
                  <div>
                    <h2 className="font-serif text-xl text-forest">Odisha MSP &amp; Market Price Reference</h2>
                    <p className="text-xs text-charcoal">Transparent floor rates across forest produce</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {MARKET_PRICES.map((item) => (
                      <Card
                        key={item.id}
                        className="p-4 bg-warm-white border border-soft-border flex flex-col justify-between"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="font-medium text-forest">{item.name}</h3>
                            <p className="text-xs text-charcoal font-odia">{item.odiaName}</p>
                          </div>
                          <span
                            className={`shrink-0 inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                              item.trend === 'up'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-cream border-soft-border text-charcoal'
                            }`}
                          >
                            {item.trend === 'up' ? <TrendingUp size={12} /> : <Minus size={12} />}
                            {item.trend === 'up' ? 'High Demand' : 'Stable'}
                          </span>
                        </div>
                        <div className="mt-3 pt-3 border-t border-soft-border flex items-baseline justify-between gap-2">
                          <div>
                            <span className="text-xs text-charcoal">MSP Floor: </span>
                            <span className="font-serif text-lg text-forest">
                              ₹{item.mspPerKg}/{item.unit}
                            </span>
                          </div>
                          <div className="text-xs text-charcoal">
                            Avg Market: <span className="font-medium text-forest">₹{item.marketAvgPerKg}</span>
                          </div>
                        </div>
                        <p className="mt-1.5 text-[11px] text-charcoal">{item.gradeNote}</p>
                      </Card>
                    ))}
                  </div>
                </section>

                {mode === 'standard' && (
                  <section className="space-y-3">
                    <div>
                      <h2 className="font-serif text-xl text-forest flex items-center gap-2">
                        <BarChart3 size={18} className="text-terracotta" />
                        <span>Produce Breakdown</span>
                      </h2>
                      <p className="text-xs text-charcoal">Recorded volume by produce type</p>
                    </div>
                    <Card className="p-4 bg-warm-white border border-soft-border space-y-3.5">
                      {analyticsByProduce.map((item) => (
                        <div key={item.name} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-forest truncate">{item.name}</span>
                            <span className="shrink-0 text-charcoal tabular-nums">{item.kg.toFixed(1)} kg</span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-cream overflow-hidden">
                            <div
                              className="h-full rounded-full bg-terracotta transition-all"
                              style={{ width: `${item.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </Card>
                  </section>
                )}
              </div>
            </>
          )}

          {activeSection === 'orders' && (
            <Card className="p-6 bg-warm-white border border-soft-border space-y-4">
              <h2 className="font-serif text-xl text-forest">Orders &amp; Dispatch</h2>
              <p className="text-sm text-charcoal">
                Active procurement requests from regional collection centres and verified buyers across Odisha.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-cream/60 border border-soft-border space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold">ORD-OD-8821</span>
                    <StatusBadge variant="info">Open Request</StatusBadge>
                  </div>
                  <p className="font-medium text-forest">Wild Forest Honey — 250 kg</p>
                  <p className="text-xs text-charcoal">
                    Destination: Bhubaneswar Central Processing Unit • ₹340/kg
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-cream/60 border border-soft-border space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold">ORD-OD-8814</span>
                    <StatusBadge variant="success">Dispatch Scheduled</StatusBadge>
                  </div>
                  <p className="font-medium text-forest">Sal Seeds (Cleaned) — 500 kg</p>
                  <p className="text-xs text-charcoal">Destination: Koraput Regional Depot • ₹47/kg</p>
                </div>
                <div className="p-4 rounded-xl bg-cream/60 border border-soft-border space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold">ORD-OD-8809</span>
                    <StatusBadge variant="warning">In Transit</StatusBadge>
                  </div>
                  <p className="font-medium text-forest">Deseeded Tamarind — 300 kg</p>
                  <p className="text-xs text-charcoal">Destination: Berhampur Spice Cluster • ₹96/kg</p>
                </div>
                <div className="p-4 rounded-xl bg-cream/60 border border-soft-border space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold">ORD-OD-8796</span>
                    <StatusBadge variant="success">Delivered</StatusBadge>
                  </div>
                  <p className="font-medium text-forest">Stick Lac — 120 kg</p>
                  <p className="text-xs text-charcoal">Destination: Rourkela Herbal Extractors • ₹285/kg</p>
                </div>
              </div>
            </Card>
          )}

          {activeSection === 'shg' && (
            <Card className="p-6 bg-warm-white border border-soft-border space-y-5">
              <h2 className="font-serif text-xl text-forest">SHG &amp; Payment Details</h2>
              <p className="text-sm text-charcoal">
                Direct-to-account MSP settlements with zero intermediary deductions.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-cream/60 border border-soft-border">
                  <p className="text-xs text-charcoal">Primary SHG</p>
                  <p className="font-medium text-forest mt-0.5">Maa Tarini SHG</p>
                </div>
                <div className="p-4 rounded-xl bg-cream/60 border border-soft-border">
                  <p className="text-xs text-charcoal">Settlement Mode</p>
                  <p className="font-medium text-forest mt-0.5">Direct Bank Transfer (DBT)</p>
                </div>
                <div className="p-4 rounded-xl bg-cream/60 border border-soft-border">
                  <p className="text-xs text-charcoal">Total Settled (Demo)</p>
                  <p className="font-medium text-emerald-700 mt-0.5">₹32,345 • 0% Deduction</p>
                </div>
              </div>
              <div className="overflow-x-auto rounded-xl border border-soft-border">
                <table className="w-full text-left text-sm">
                  <thead className="bg-cream/80 border-b border-soft-border text-xs uppercase text-charcoal">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">DBT Ref</th>
                      <th className="px-4 py-2.5 font-semibold">SHG / Group</th>
                      <th className="px-4 py-2.5 font-semibold">Batch</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Amount</th>
                      <th className="px-4 py-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-soft-border">
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs">UTR-OD-90412</td>
                      <td className="px-4 py-2.5">Maa Tarini SHG</td>
                      <td className="px-4 py-2.5 font-mono text-xs">OD-KND-4012</td>
                      <td className="px-4 py-2.5 text-right font-medium">₹13,600</td>
                      <td className="px-4 py-2.5"><StatusBadge variant="success">Settled</StatusBadge></td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs">UTR-OD-90388</td>
                      <td className="px-4 py-2.5">Niyamgiri Van SHG</td>
                      <td className="px-4 py-2.5 font-mono text-xs">OD-RYG-4038</td>
                      <td className="px-4 py-2.5 text-right font-medium">₹9,625</td>
                      <td className="px-4 py-2.5"><StatusBadge variant="success">Settled</StatusBadge></td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs">UTR-OD-90341</td>
                      <td className="px-4 py-2.5">Chitrakonda Mahila SHG</td>
                      <td className="px-4 py-2.5 font-mono text-xs">OD-MLK-4051</td>
                      <td className="px-4 py-2.5 text-right font-medium">₹9,120</td>
                      <td className="px-4 py-2.5"><StatusBadge variant="success">Settled</StatusBadge></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {activeSection === 'profile' && (
            <Card className="p-6 bg-warm-white border border-soft-border space-y-4 max-w-2xl">
              <h2 className="font-serif text-xl text-forest">Collector Profile &amp; Interface Mode</h2>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3 py-2 border-b border-soft-border">
                  <span className="text-charcoal">Interface Mode</span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setMode((m) => (m === 'standard' ? 'easy' : 'standard'))}
                    aria-pressed={mode === 'easy'}
                  >
                    {mode === 'standard' ? 'Standard (Full Analytics)' : 'Easy Mode (Simplified)'}
                  </Button>
                </div>
                <div className="flex items-center justify-between gap-3 py-2 border-b border-soft-border">
                  <span className="text-charcoal">Operating Region</span>
                  <span className="font-medium text-forest">All Odisha Forest Districts</span>
                </div>
              </div>
            </Card>
          )}

          {activeSection === 'support' && (
            <Card className="p-6 bg-warm-white border border-soft-border space-y-4 max-w-2xl">
              <h2 className="font-serif text-xl text-forest">Help &amp; Support</h2>
              <p className="text-sm text-charcoal">
                Need help with digital weighment, moisture grading, or MSP settlement? Contact your nearest
                Collection Centre facilitator or use the Samagna Assistant.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/verify">
                  <Button variant="secondary" size="sm">Verify a Batch Code</Button>
                </Link>
                <Link href="/collector">
                  <Button variant="primary" size="sm">Open Collector App</Button>
                </Link>
              </div>
            </Card>
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Community portal sections"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-warm-white border-t border-soft-border flex items-stretch justify-around px-1 pb-[env(safe-area-inset-bottom)]"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-1 flex-col items-center justify-center gap-1 min-h-[56px] py-2 px-1 rounded-lg text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-terracotta ${
                active ? 'text-terracotta' : 'text-charcoal hover:text-forest'
              }`}
            >
              <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
              <span>{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[80] lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileMenuOpen(false)} aria-hidden="true" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Community portal menu"
            className="relative w-64 max-w-full bg-forest text-cream h-full p-4 flex flex-col"
          >
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <SamagnaLogo size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="inline-flex items-center justify-center h-11 w-11 rounded-lg text-cream/80 hover:text-warm-white hover:bg-white/10"
              >
                <X size={18} />
              </button>
            </div>
            <nav className="mt-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 min-h-[44px] rounded-xl text-sm font-medium ${
                      active ? 'bg-terracotta text-warm-white' : 'text-cream/80 hover:bg-white/10'
                    }`}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="mt-auto pt-4 border-t border-white/10 space-y-3">
              <button
                type="button"
                onClick={() => setMode((m) => (m === 'standard' ? 'easy' : 'standard'))}
                aria-pressed={mode === 'easy'}
                className="w-full flex items-center gap-2 text-xs min-h-[40px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-cream transition-colors"
              >
                <Sparkles size={14} className="text-terracotta" />
                <span>{mode === 'easy' ? 'Easy Mode is on' : 'Switch to Easy Mode'}</span>
              </button>
              <Link
                href="/"
                className="flex items-center gap-2 text-xs text-cream/70 hover:text-warm-white px-3 min-h-[40px]"
              >
                <ArrowLeft size={14} />
                <span>Back to Samagna Home</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Record Produce Modal */}
      {showRecordModal && (
        <div
          className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-4 bg-forest/50 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowRecordModal(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="record-produce-title"
            className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-xl border border-soft-border bg-warm-white p-5 sm:p-6 space-y-4 shadow-modal"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="record-produce-title" className="font-serif text-xl text-forest">
                  Record Forest Produce
                </h3>
                <p className="mt-0.5 text-xs text-charcoal">
                  Saved as <span className="font-medium text-forest">Pending Check</span> until the centre
                  verifies weight and grade.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRecordModal(false)}
                aria-label="Close record form"
                className="shrink-0 -mt-1 -mr-1 inline-flex items-center justify-center h-11 w-11 rounded-lg text-charcoal hover:text-forest hover:bg-cream focus-visible:outline-2 focus-visible:outline-terracotta"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleRecordSubmit} className="space-y-3.5">
              <div>
                <label htmlFor="record-produce" className="block text-xs font-medium text-charcoal mb-1">
                  Produce
                </label>
                <select
                  id="record-produce"
                  value={formProduce}
                  onChange={(e) => setFormProduce(e.target.value)}
                  className={FIELD_CLASS}
                >
                  {MARKET_PRICES.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name} (MSP ₹{p.mspPerKg}/kg)
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="record-collector" className="block text-xs font-medium text-charcoal mb-1">
                    Collector Name
                  </label>
                  <input
                    id="record-collector"
                    type="text"
                    required
                    value={formCollector}
                    onChange={(e) => setFormCollector(e.target.value)}
                    placeholder="e.g. Sita Majhi"
                    className={FIELD_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="record-weight" className="block text-xs font-medium text-charcoal mb-1">
                    Weight (kg)
                  </label>
                  <input
                    id="record-weight"
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min="0.5"
                    required
                    value={formWeight}
                    onChange={(e) => setFormWeight(e.target.value)}
                    placeholder="e.g. 25.5"
                    className={FIELD_CLASS}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="record-district" className="block text-xs font-medium text-charcoal mb-1">
                    District
                  </label>
                  <select
                    id="record-district"
                    value={formDistrict}
                    onChange={(e) => setFormDistrict(e.target.value)}
                    className={FIELD_CLASS}
                  >
                    {ODISHA_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="record-shg" className="block text-xs font-medium text-charcoal mb-1">
                    SHG Name
                  </label>
                  <input
                    id="record-shg"
                    type="text"
                    value={formShg}
                    onChange={(e) => setFormShg(e.target.value)}
                    className={FIELD_CLASS}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="record-centre" className="block text-xs font-medium text-charcoal mb-1">
                  Collection Centre
                </label>
                <input
                  id="record-centre"
                  type="text"
                  value={formCentre}
                  onChange={(e) => setFormCentre(e.target.value)}
                  className={FIELD_CLASS}
                />
              </div>
              {previewPayout !== null && (
                <div className="flex items-center justify-between rounded-lg bg-cream/60 border border-soft-border px-3 py-2 text-xs">
                  <span className="text-charcoal">Estimated MSP payout</span>
                  <span className="font-semibold text-forest tabular-nums">
                    ₹{previewPayout.toLocaleString('en-IN')}
                  </span>
                </div>
              )}
              <div className="pt-1 flex items-center justify-end gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={() => setShowRecordModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Batch
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
