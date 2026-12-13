'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAppStore, DemoRole } from '../../store/useAppStore';
import { StatusBadge } from '../ui/StatusBadge';
import { Button } from '../ui/Button';
import { cn } from '../../lib/utils';
import { useFontScale } from '../../lib/useFontScale';
import { useOffline } from '../../lib/useOffline';
import { SyncDrawer } from '../sync/SyncDrawer';
import { ConflictDrawer } from '../sync/ConflictDrawer';
import { Wifi, WifiOff, RefreshCw, X, ChevronDown, Type, LogOut, UserCheck, ShoppingBag, BarChart3, LayoutGrid, Bell, Menu, ShieldCheck } from 'lucide-react';
import { SamagnaLogo } from '../ui/SamagnaLogo';
import { useAuthSession } from '../../lib/useAuthSession';
import { AppLauncherModal } from './AppLauncherModal';
import { NotificationDrawer } from './NotificationDrawer';

export const TopBar: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuthSession();
  const {
    isOffline,
    toggleOffline,
    pendingRecords,
    isSyncing,
    syncNow,
    activeRole,
    setActiveRole,
    language,
    setLanguage,
    unreadNotificationCount,
    toggleNotificationDrawer,
    toggleAppLauncher,
  } = useAppStore();

  const { fontScale, cycleFontScale } = useFontScale();
  const {
    isOffline: offlineState,
    isSyncing: syncingState,
    queue,
    queuedCount,
    conflictCount,
    lastSyncedFormatted,
    queueSizeKb,
    wifiOnly,
    setWifiOnly,
    syncAll,
    retryItem,
    deleteItem,
    activeConflict,
    setActiveConflict,
    resolveConflictKeepLocal,
    resolveConflictKeepServer,
    resolveConflictMerge,
    isRecordBlocked,
  } = useOffline();

  const [isSyncDrawerOpen, setIsSyncDrawerOpen] = useState(false);
  const [isConflictDrawerOpen, setIsConflictDrawerOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Close mobile drawer on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  // Sync role state from route across all 12 platform experiences
  useEffect(() => {
    if (pathname.startsWith('/collector') && activeRole !== 'collector') {
      setActiveRole('collector');
    } else if (pathname.startsWith('/collection') && activeRole !== 'collection_manager') {
      setActiveRole('collection_manager');
    } else if ((pathname.startsWith('/inventory') || pathname.startsWith('/warehouse')) && activeRole !== 'inventory_manager') {
      setActiveRole('inventory_manager');
    } else if (pathname.startsWith('/facilitator') && activeRole !== 'facilitator') {
      setActiveRole('facilitator');
    } else if ((pathname.startsWith('/institutional') || pathname.startsWith('/admin')) && activeRole !== 'admin') {
      setActiveRole('admin');
    } else if (pathname.startsWith('/trade') && activeRole !== 'b2b_buyer') {
      setActiveRole('b2b_buyer');
    } else if (pathname.startsWith('/processing') && activeRole !== 'processor') {
      setActiveRole('processor');
    } else if (pathname.startsWith('/logistics') && activeRole !== 'logistics') {
      setActiveRole('logistics');
    } else if (pathname.startsWith('/distribution') && activeRole !== 'retail_partner') {
      setActiveRole('retail_partner');
    } else if ((pathname.startsWith('/revenue') || pathname.startsWith('/ecosystem') || pathname.startsWith('/reports')) && activeRole !== 'finance_officer') {
      setActiveRole('finance_officer');
    }
  }, [pathname, activeRole, setActiveRole]);

  const handleRoleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newRole = e.target.value as DemoRole;
    setActiveRole(newRole);
    if (newRole === 'collector') {
      router.push('/collector');
    } else if (newRole === 'collection_manager') {
      router.push('/collection');
    } else if (newRole === 'inventory_manager') {
      router.push('/inventory');
    } else if (newRole === 'facilitator') {
      router.push('/facilitator');
    } else if (newRole === 'admin') {
      router.push('/institutional');
    } else if (newRole === 'b2b_buyer') {
      router.push('/trade');
    } else if (newRole === 'processor') {
      router.push('/processing');
    } else if (newRole === 'logistics') {
      router.push('/logistics');
    } else if (newRole === 'retail_partner') {
      router.push('/distribution');
    } else if (newRole === 'finance_officer') {
      router.push('/revenue');
    }
  };

  const isCollectorView = pathname.startsWith('/collector');

  return (
    <header className="sticky top-0 z-40 w-full flex flex-col border-b border-rule/70 bg-warm-white/90 backdrop-blur-xl select-none shadow-[0_1px_0_rgba(21,36,16,0.03)]">
      {/* Top Bar Row */}
      <div className="flex h-[54px] items-center justify-between px-4 sm:px-6 gap-3">
        {/* Left: Brand Logo, Suite Launcher & Role Switcher */}
        <div className="flex items-center gap-2.5">
          <Link href="/" className="flex items-center gap-1.5 focus:outline-2 focus:outline-accent">
            <SamagnaLogo variant="forest" size="sm" />
          </Link>

          {/* Samagna Multi-Experience Suite Launcher Button */}
          <button
            type="button"
            onClick={toggleAppLauncher}
            className="h-8 px-2.5 rounded-lg border border-rule/80 bg-white/70 hover:bg-white hover:border-forest/30 text-ink hover:text-forest transition-colors flex items-center gap-1.5 focus:outline-2 focus:outline-accent shadow-none"
            title={language === 'OR' ? 'ସମଗ୍ରା ସୁଇଟ୍ ଲଞ୍ଚର୍ (୧୨ଟି ଅନୁଭୂତି)' : 'Samagna Suite Launcher (12 Experiences)'}
            aria-label="Open Samagna Multi-Experience Suite Launcher"
          >
            <LayoutGrid size={14} className="text-accent" />
            <span className="font-mono text-[11px] font-bold hidden md:inline">
              {language === 'OR' ? 'ସୁଇଟ୍' : 'Suite'}
            </span>
          </button>

          <div className="hidden sm:block h-4 w-px bg-rule" />
          <div className="hidden lg:flex flex-col justify-center">
            <div className="flex items-center gap-1.5">
            <label
              htmlFor="demo-role-select"
              className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted whitespace-nowrap sr-only sm:not-sr-only"
            >
              {language === 'OR' ? 'ଭୂମିକା:' : 'Role:'}
            </label>
            <div className="relative">
              <select
                id="demo-role-select"
                value={activeRole}
                onChange={handleRoleChange}
                aria-label="Role switcher"
                className={cn(
                  'h-8 max-w-[110px] sm:max-w-[170px] md:max-w-[230px] truncate appearance-none rounded-lg border border-rule/80 bg-white/70 pl-2.5 pr-6 text-[12px] font-medium text-ink transition-colors',
                  'hover:border-ink-subtle focus:outline-2 focus:outline-accent focus:outline-offset-0 cursor-pointer shadow-none',
                  language === 'OR' && 'font-odia text-[13px]'
                )}
              >
                <option value="collector">
                  {language === 'OR' ? 'ରାଇମତୀ ସୋରେନ (ଆଦିବାସୀ ସଂଗ୍ରାହକ)' : 'Sunita Soren (Tribal Collector)'}
                </option>
                <option value="collection_manager">
                  {language === 'OR' ? 'ଆର. ମହାନ୍ତି (ସଂଗ୍ରହ ପରିଚାଳକ)' : 'R. Mohanty (Collection Manager)'}
                </option>
                <option value="inventory_manager">
                  {language === 'OR' ? 'ଏସ. ଦାସ (ଗୋଦାମ ପରିଚାଳକ)' : 'S. Das (Warehouse Manager)'}
                </option>
                <option value="facilitator">
                  {language === 'OR' ? 'ସୁମିତ୍ରା ମାର୍ଣ୍ଡି (ଦଳ ସଂଯୋଜକ)' : 'Sumitra Marndi (SHG Lead)'}
                </option>
                <option value="admin">
                  {language === 'OR' ? 'ଏ. ପଟ୍ଟନାୟକ (ଜିଲ୍ଲା ଅଧିକାରୀ · B2G)' : 'A. Patnaik (District Admin · B2G)'}
                </option>
                <option value="b2b_buyer">
                  {language === 'OR' ? 'ଡାବର ଇଣ୍ଡିଆ (ପାଇକାରୀ କ୍ରେତା · B2B)' : 'Dabur India (B2B Bulk Buyer)'}
                </option>
                <option value="processor">
                  {language === 'OR' ? 'କୋରାପୁଟ ଡିସିଡିଂ (ପ୍ରକ୍ରିୟାକରଣ କେନ୍ଦ୍ର)' : 'Koraput Deseeding (Processor)'}
                </option>
                <option value="logistics">
                  {language === 'OR' ? 'ଉତ୍କଳ ଲଜିଷ୍ଟିକ୍ସ (ପରିବହନକାରୀ)' : 'Utkal Freight (Logistics Carrier)'}
                </option>
                <option value="retail_partner">
                  {language === 'OR' ? 'ଉତ୍କଳିକା ହସ୍ତତନ୍ତ (ଖୁଚୁରା ବିତରକ)' : 'Utkalika Crafts (Retail Partner)'}
                </option>
                <option value="finance_officer">
                  {language === 'OR' ? 'ଆର୍ଥିକ ନିୟନ୍ତ୍ରକ (ରାଜସ୍ୱ ଓ ସମାଧାନ)' : 'Financial Comptroller (Revenue)'}
                </option>
              </select>
              <ChevronDown
                size={16}
                strokeWidth={1.5}
                className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-ink-muted"
              />
            </div>
          </div>
          {user ? (
            <span className="mt-0.5 flex max-w-[240px] min-w-0 items-center gap-1 text-[10px] font-mono font-semibold leading-none tracking-tight text-accent">
              <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-success animate-pulse" />
              <span className="truncate">{user.fullName || user.username}</span>
              <span className="hidden shrink-0 text-ink-muted xl:inline">({user.role})</span>
            </span>
          ) : (
            <Link
              href="/login"
              className="text-[10px] font-mono text-accent hover:underline leading-none mt-0.5 tracking-tight"
            >
              {language === 'OR' ? 'ପ୍ରାମାଣିକ ଅଭିଗମନ · ଲଗଇନ୍' : 'Authenticated Ledger · Log In →'}
            </Link>
          )}
          </div>
        </div>

        {/* Center: Always-Visible, Always-Tappable Offline Pill (Rule 9) */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => setIsSyncDrawerOpen(true)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 px-3 rounded-full border transition-colors shadow-none select-none",
              offlineState
                ? "border-warning/50 bg-warning/10 hover:border-warning"
                : "border-rule/80 bg-white/65 hover:bg-white hover:border-forest/25"
            )}
            aria-label="Open global sync ledger drawer"
            title="Click to view global sync queue and conflict status"
          >
            <span
              className={cn(
                "w-2 h-2 rounded-full shrink-0",
                offlineState ? "bg-warning" : "bg-success"
              )}
            />
            <span className="font-mono text-[11px] font-bold text-ink">
              {offlineState ? (language === 'OR' ? 'ଅଫଲାଇନ୍' : 'Offline') : (language === 'OR' ? 'ଅନଲାଇନ୍' : 'Online')}
            </span>

            <span className="text-ink-subtle font-mono text-[11px]">·</span>

            <span className={cn(
              "font-mono text-[11px] font-semibold tabular-nums",
              queuedCount > 0 ? "text-warning" : "text-ink-muted"
            )}>
              {queuedCount} {language === 'OR' ? 'ବାକି' : 'queued'}
            </span>

            {conflictCount > 0 && (
              <span className="text-[10px] font-mono px-1 rounded-[2px] bg-danger text-white font-bold">
                {conflictCount} conflict
              </span>
            )}

            <span className="text-ink-subtle font-mono text-[11px] hidden sm:inline">·</span>

            <span className="font-mono text-[10px] text-ink-subtle hidden sm:inline tabular-nums">
              {lastSyncedFormatted}
            </span>
          </button>
        </div>

        {/* Right: Desktop Controls */}
        <div className="hidden md:flex items-center gap-2">
          {/* Forest Store Link */}
          <Link
            href="/store"
            className="h-9 px-3 rounded-lg border border-accent/30 bg-accent/10 text-accent hover:bg-accent hover:text-white transition-colors text-[11px] font-semibold flex items-center gap-1.5 select-none"
            title="Forest Store (Direct Consumer & Wholesale)"
          >
            <ShoppingBag size={14} />
            <span className="hidden xl:inline">Store</span>
          </Link>
          {/* Business Intelligence & Traceability Reports */}
          <Link
            href="/reports"
            className="h-9 px-3 rounded-lg border border-rule/80 bg-white/60 text-ink-muted hover:border-forest/30 hover:text-forest transition-colors text-[11px] font-medium flex items-center gap-1.5 select-none"
            title="Operational Business Intelligence & Traceability Reporting"
          >
            <BarChart3 size={14} />
            <span className="hidden xl:inline">BI &amp; Reports</span>
          </Link>

          {/* Unified Value-Chain Notification Center Bell */}
          <button
            type="button"
            onClick={toggleNotificationDrawer}
            className="relative h-9 w-9 rounded-lg border border-rule/80 bg-white/60 hover:bg-white hover:text-forest transition-colors flex items-center justify-center focus:outline-2 focus:outline-accent shadow-none"
            title={language === 'OR' ? 'ସୂଚନା ଏବଂ ସତର୍କତା କେନ୍ଦ୍ର' : 'Unified Value-Chain Notifications'}
            aria-label="Open notifications"
          >
            <Bell size={15} />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-1 -right-1 px-1 min-w-[16px] h-[16px] rounded-full bg-accent text-white font-mono text-[9px] font-bold flex items-center justify-center">
                {unreadNotificationCount}
              </span>
            )}
          </button>
          {/* In collector view, allow quick demo offline toggle in top bar */}
          {isCollectorView && (
            <button
              onClick={toggleOffline}
              title={isOffline ? 'Switch to Online mode' : 'Simulate Offline mode'}
              className={cn(
                'h-[28px] px-2 rounded-[4px] border text-[11px] font-mono font-medium flex shrink-0 items-center gap-1 whitespace-nowrap transition-colors select-none',
                isOffline
                  ? 'border-warning bg-warning/10 text-warning'
                  : 'border-rule bg-surface text-ink-muted hover:border-ink-subtle'
              )}
            >
              {isOffline ? <WifiOff size={16} strokeWidth={1.5} /> : <Wifi size={16} strokeWidth={1.5} />}
              <span className="hidden xl:inline">{isOffline ? 'Sim Offline' : 'Sim Online'}</span>
            </button>
          )}

          {/* Font Scale Cycle Button "A+" (INTERACTION & ACCESSIBILITY) */}
          <button
            onClick={cycleFontScale}
            title={`Cycle base font size: 16px → 18px → 20px (Current: ${fontScale}px)`}
            aria-label={`Cycle font size, current ${fontScale} pixels`}
            className={cn(
              'hidden sm:flex h-9 px-2.5 rounded-lg border border-rule/80 bg-white/60 text-[12px] font-semibold text-ink transition-colors select-none items-center gap-1',
              'hover:border-ink-subtle hover:bg-surface active:bg-bg-sunken focus:outline-2 focus:outline-accent focus:outline-offset-0'
            )}
          >
            <span>A+</span>
            <span className="hidden xl:inline text-[10px] font-normal text-ink-subtle">({fontScale})</span>
          </button>

          {/* Language Toggle: EN / ଓଡ଼ିଆ as two 32px rectangular buttons */}
          <div className="flex items-center border border-rule/80 rounded-lg overflow-hidden bg-white/60">
            <button
              onClick={() => setLanguage('EN')}
              className={cn(
                'h-9 px-3 text-[12px] font-medium transition-colors border-r border-rule/80',
                language === 'EN'
                  ? 'bg-surface text-ink font-semibold'
                  : 'bg-transparent text-ink-muted hover:text-ink'
              )}
              aria-label="Switch language to English"
            >
              EN
            </button>
            <button
              onClick={() => setLanguage('OR')}
              className={cn(
                'h-9 px-3 text-[12px] font-medium transition-colors font-odia',
                language === 'OR'
                  ? 'bg-surface text-ink font-semibold'
                  : 'bg-transparent text-ink-muted hover:text-ink'
              )}
              aria-label="Switch language to Odia"
            >
              ଓଡ଼ିଆ
            </button>
          </div>

          {/* Visible Logout Option (Prompt 2 requirement) */}
          <button
            onClick={() => logout('loggedout')}
            title={language === 'OR' ? 'ଲଗ୍ ଆଉଟ୍ କରନ୍ତୁ' : 'Log out of session'}
            aria-label="Log out"
            className="h-9 px-3 rounded-lg border border-rule/80 bg-white/60 text-[12px] font-medium text-ink-muted hover:text-danger hover:border-danger/40 transition-colors flex items-center gap-1.5 focus:outline-2 focus:outline-accent"
          >
            <LogOut size={14} strokeWidth={1.75} />
            <span className="hidden xl:inline font-mono text-[11px]">
              {language === 'OR' ? 'ଲଗଆଉଟ୍' : 'Logout'}
            </span>
          </button>
        </div>

        {/* Right: Mobile Compact Controls (< md) */}
        <div className="md:hidden flex items-center gap-2">
          {/* Notification bell on mobile */}
          <button
            type="button"
            onClick={toggleNotificationDrawer}
            className="relative h-10 w-10 rounded-xl border border-rule/80 bg-white/70 hover:bg-white text-ink-muted hover:text-forest transition-colors flex items-center justify-center focus:outline-2 focus:outline-accent shadow-none active:scale-95"
            title={language === 'OR' ? 'ସୂଚନା ଏବଂ ସତର୍କତା କେନ୍ଦ୍ର' : 'Unified Value-Chain Notifications'}
            aria-label="Open notifications"
          >
            <Bell size={17} />
            {unreadNotificationCount > 0 && (
              <span className="absolute 1 top-1 right-1 px-1 min-w-[15px] h-[15px] rounded-full bg-accent text-white font-mono text-[9px] font-bold flex items-center justify-center">
                {unreadNotificationCount}
              </span>
            )}
          </button>

          {/* Mobile Navigation Drawer Toggle (Hamburger 3-line / X) */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="h-10 w-10 rounded-xl border border-rule/80 bg-white/70 hover:bg-white text-ink hover:text-forest transition-all flex items-center justify-center focus:outline-2 focus:outline-accent shadow-none active:scale-95"
            aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Slide-Down Navigation Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-rule/70 bg-warm-white px-4 py-4 space-y-3.5 shadow-elevated animate-in fade-in duration-150">
          {/* Quick Home and Suite Launcher Buttons */}
          <div className="grid grid-cols-2 gap-2 text-xs font-sans">
            <Link
              href="/"
              onClick={() => setIsMobileMenuOpen(false)}
              className="h-11 px-3 rounded-[4px] border border-rule bg-bg-sunken hover:bg-surface text-ink flex items-center justify-center gap-2 font-semibold"
            >
              <span>← Public Home</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                toggleAppLauncher();
              }}
              className="h-11 px-3 rounded-[4px] border border-accent/40 bg-accent/10 hover:bg-accent/20 text-accent flex items-center justify-center gap-1.5 font-bold"
            >
              <LayoutGrid size={15} />
              <span>12 Experiences</span>
            </button>
          </div>

          {/* Role selector in mobile drawer */}
          <div className="p-3 rounded-[4px] bg-bg-sunken border border-rule space-y-1.5">
            <label
              htmlFor="mobile-demo-role-select"
              className="block text-[11px] font-sans font-semibold uppercase tracking-[0.06em] text-ink-muted"
            >
              {language === 'OR' ? 'ଭୂମିକା ପରିବର୍ତ୍ତନ (୧୦ ଅନୁଭୂତି):' : 'Active Role / Persona (10 Roles):'}
            </label>
            <div className="relative">
              <select
                id="mobile-demo-role-select"
                value={activeRole}
                onChange={(e) => {
                  handleRoleChange(e);
                  setIsMobileMenuOpen(false);
                }}
                className={cn(
                  'h-[40px] w-full appearance-none rounded-[4px] border border-rule bg-surface pl-3 pr-8 text-xs font-sans font-medium text-ink transition-colors',
                  'hover:border-ink-subtle focus:outline-2 focus:outline-accent focus:outline-offset-0 cursor-pointer shadow-none',
                  language === 'OR' && 'font-odia text-[13px]'
                )}
              >
                <option value="collector">
                  {language === 'OR' ? 'ସୁନୀତା ସୋରେନ (ଆଦିବାସୀ ସଂଗ୍ରାହକ)' : 'Sunita Soren (Tribal Collector)'}
                </option>
                <option value="facilitator">
                  {language === 'OR' ? 'ସୁମିତ୍ରା ମାର୍ଣ୍ଡି (ଦଳ ସଂଯୋଜକ)' : 'Sumitra Marndi (SHG Lead)'}
                </option>
                <option value="collection_manager">
                  {language === 'OR' ? 'ଆର. ମହାନ୍ତି (ସଂଗ୍ରହ ପରିଚାଳକ)' : 'R. Mohanty (Collection Manager)'}
                </option>
                <option value="inventory_manager">
                  {language === 'OR' ? 'ଏସ. ଦାସ (ଗୋଦାମ ପରିଚାଳକ)' : 'S. Das (Warehouse Manager)'}
                </option>
                <option value="admin">
                  {language === 'OR' ? 'ଏ. ପଟ୍ଟନାୟକ (ଜିଲ୍ଲା ଅଧିକାରୀ · B2G)' : 'A. Patnaik (District Admin · B2G)'}
                </option>
                <option value="b2b_buyer">
                  {language === 'OR' ? 'ଡାବର ଇଣ୍ଡିଆ (ପାଇକାରୀ କ୍ରେତା · B2B)' : 'Dabur India (B2B Bulk Buyer)'}
                </option>
                <option value="processor">
                  {language === 'OR' ? 'କୋରାପୁଟ ଡିସିଡିଂ (ପ୍ରକ୍ରିୟାକରଣ କେନ୍ଦ୍ର)' : 'Koraput Deseeding (Processor)'}
                </option>
                <option value="logistics">
                  {language === 'OR' ? 'ଉତ୍କଳ ଲଜିଷ୍ଟିକ୍ସ (ପରିବହନକାରୀ)' : 'Utkal Freight (Logistics Carrier)'}
                </option>
                <option value="retail_partner">
                  {language === 'OR' ? 'ଉତ୍କଳିକା ହସ୍ତତନ୍ତ (ଖୁଚୁରା ବିତରକ)' : 'Utkalika Crafts (Retail Partner)'}
                </option>
                <option value="finance_officer">
                  {language === 'OR' ? 'ଆର୍ଥିକ ନିୟନ୍ତ୍ରକ (ରାଜସ୍ୱ ଓ ସମାଧାନ)' : 'Financial Comptroller (Revenue)'}
                </option>
              </select>
              <ChevronDown
                size={16}
                strokeWidth={1.5}
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted"
              />
            </div>
          </div>

          {/* Quick links & controls */}
          <div className="grid grid-cols-3 gap-2 text-xs font-sans">
            <Link
              href="/store"
              onClick={() => setIsMobileMenuOpen(false)}
              className="h-11 px-2.5 rounded-[4px] border border-rule bg-bg-sunken hover:bg-surface text-ink flex flex-col items-center justify-center gap-0.5 font-semibold text-[11px]"
            >
              <ShoppingBag size={14} className="text-accent" />
              <span>Forest Store</span>
            </Link>
            <Link
              href="/verify"
              onClick={() => setIsMobileMenuOpen(false)}
              className="h-11 px-2.5 rounded-[4px] border border-rule bg-bg-sunken hover:bg-surface text-ink flex flex-col items-center justify-center gap-0.5 font-semibold text-[11px]"
            >
              <ShieldCheck size={14} className="text-accent" />
              <span>Verify Batch</span>
            </Link>
            <Link
              href="/reports"
              onClick={() => setIsMobileMenuOpen(false)}
              className="h-11 px-2.5 rounded-[4px] border border-rule bg-bg-sunken hover:bg-surface text-ink flex flex-col items-center justify-center gap-0.5 font-semibold text-[11px]"
            >
              <BarChart3 size={14} className="text-accent" />
              <span>BI Reports</span>
            </Link>
          </div>

          {/* Language and Font Scale Row */}
          <div className="flex items-center justify-between pt-2 border-t border-rule">
            <div className="flex items-center gap-2">
              <span className="text-xs font-sans text-ink-muted">Language:</span>
              <div className="flex items-center border border-rule/80 rounded-lg overflow-hidden bg-white/60">
                <button
                  type="button"
                  onClick={() => setLanguage('EN')}
                  className={cn(
                    'h-[34px] px-3 text-xs font-sans transition-colors border-r border-rule',
                    language === 'EN' ? 'bg-surface text-ink font-bold' : 'text-ink-muted'
                  )}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('OR')}
                  className={cn(
                    'h-[34px] px-3 text-xs transition-colors font-odia',
                    language === 'OR' ? 'bg-surface text-ink font-bold' : 'text-ink-muted'
                  )}
                >
                  ଓଡ଼ିଆ
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={cycleFontScale}
              className="h-[34px] px-3 rounded-[4px] border border-rule bg-bg-sunken text-xs font-sans font-bold text-ink flex items-center gap-1"
            >
              <span>A+</span>
              <span className="text-[11px] font-normal text-ink-subtle">({fontScale}px)</span>
            </button>
          </div>

          {/* Logout Button on Mobile */}
          <button
            type="button"
            onClick={() => {
              setIsMobileMenuOpen(false);
              logout('loggedout');
            }}
            className="w-full h-11 rounded-[4px] border border-danger/30 bg-danger/10 text-danger hover:bg-danger hover:text-white transition-colors text-xs font-sans font-bold flex items-center justify-center gap-2"
          >
            <LogOut size={15} />
            <span>{language === 'OR' ? 'ଲଗଆଉଟ୍ କରନ୍ତୁ' : 'Log Out of Ledger'}</span>
          </button>
        </div>
      )}

      {/* Persistent 32px Banner (Offline Signal / Prototype Disclaimer) */}
      <div className={cn(
        "h-[28px] w-full border-t border-rule/60 flex items-center justify-center px-4 text-center transition-colors",
        offlineState ? "bg-warning/10 text-warning border-warning/40 font-semibold" : "bg-bg-sunken/60 text-ink-muted"
      )}>
        <span className={cn(
          "text-[10.5px] uppercase tracking-[0.08em] font-medium font-mono truncate",
          language === 'OR' && "font-odia tracking-normal text-[12px]"
        )}>
          {offlineState
            ? (language === 'OR'
                ? `ଏହି ଫୋନରେ ସାଇତା ହୋଇଛି। ନେଟୱର୍କ ଫେରିଲେ ପଠାଯିବ (${queuedCount || 1} ଟି ବାକି ଅଛି)`
                : `Saved on this phone. Will send when network returns (${queuedCount || 1} pending).`)
            : (language === 'OR'
                ? 'ପ୍ରୋଟୋଟାଇପ୍ — ଦର, ପେମେଣ୍ଟ ଏବଂ ପରିଚୟ ଯାଞ୍ଚ କେବଳ ପରୀକ୍ଷାମୂଳକ।'
                : 'Prototype — rates, payments, and identity checks are simulated.')}
        </span>
      </div>

      {/* Global Sync Drawer (Rule 4, 8, 9) */}
      <SyncDrawer
        open={isSyncDrawerOpen}
        onOpenChange={setIsSyncDrawerOpen}
        queue={queue}
        isSyncing={syncingState}
        isOffline={offlineState}
        lastSyncedFormatted={lastSyncedFormatted}
        queueSizeKb={queueSizeKb}
        wifiOnly={wifiOnly}
        onToggleWifiOnly={setWifiOnly}
        onSyncAll={syncAll}
        onRetryItem={retryItem}
        onDeleteItem={deleteItem}
        onOpenConflict={(item) => {
          setActiveConflict(item);
          setIsConflictDrawerOpen(true);
        }}
        isRecordBlocked={isRecordBlocked}
      />

      {/* Global Conflict Drawer (Rule 5) */}
      <ConflictDrawer
        conflict={activeConflict}
        open={isConflictDrawerOpen || !!activeConflict}
        onOpenChange={(open) => {
          setIsConflictDrawerOpen(open);
          if (!open) setActiveConflict(null);
        }}
        onKeepLocal={resolveConflictKeepLocal}
        onKeepServer={resolveConflictKeepServer}
        onMerge={resolveConflictMerge}
      />

      {/* Samagna Multi-Experience Suite Launcher Modal */}
      <AppLauncherModal />

      {/* Unified Value-Chain Notification Center Drawer */}
      <NotificationDrawer />
    </header>
  );
};
