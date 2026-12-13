'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAppStore } from '../../store/useAppStore';
import { cn } from '../../lib/utils';
import { SamagnaLogo } from '../ui/SamagnaLogo';
import {
  Scale,
  Users,
  Truck,
  History,
  Warehouse,
  ShieldAlert,
  FileSpreadsheet,
  FileText,
  Sliders,
  Wifi,
  WifiOff,
  LogOut,
} from 'lucide-react';

interface ManagerSidebarProps {
  role: 'collection_manager' | 'inventory_manager';
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<any>;
  badge?: string;
  count?: string;
  alert?: boolean;
}

export const ManagerSidebar: React.FC<ManagerSidebarProps> = ({ role }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { isOffline, toggleOffline } = useAppStore();
  const [currentHash, setCurrentHash] = useState<string>('');
  const [isMobileExpanded, setIsMobileExpanded] = useState<boolean>(false);

  useEffect(() => {
    const handleHashChange = () => {
      if (typeof window !== 'undefined') {
        setCurrentHash(window.location.hash || '');
      }
    };
    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handleHashChange);
    };
  }, []);

  const isCollection = role === 'collection_manager';

  const navItems: NavItem[] = isCollection
    ? [
        { href: '/collection', label: 'Field Aggregation', icon: Scale, badge: '100 kg' },
        { href: '/collection#collectors', label: 'Tribal Collectors', icon: Users, count: '3' },
        { href: '/collection#dispatches', label: 'Transit Dispatches', icon: Truck },
        { href: '/collection#audit', label: 'Custody Audit Log', icon: History },
      ]
    : [
        { href: '/inventory', label: 'Depôt Re-Weigh', icon: Warehouse, badge: 'Lot #BS-402' },
        { href: '/inventory#shrinkage', label: 'Moisture Protocols', icon: FileSpreadsheet },
        { href: '/inventory#quarantine', label: 'Quarantine Review', icon: ShieldAlert, alert: true },
        { href: '/inventory#ledger', label: 'Stock Ledgers', icon: FileText },
      ];

  const managerProfile = isCollection
    ? { name: 'R. Mohanty', id: 'CM-12', role: 'Field Collection Manager', center: 'Karanjia Point #01' }
    : { name: 'S. Das', id: 'IM-04', role: 'Warehouse Inventory Manager', center: 'Baripada Depôt #02' };

  const isDesignActive = pathname === '/design';

  return (
    <aside className="w-full md:w-[248px] shrink-0 md:min-h-[calc(100vh-82px)] flex flex-col bg-[linear-gradient(180deg,#1B2C1B_0%,#152410_100%)] text-sidebar-ink select-none border-b md:border-b-0 md:border-r border-white/10 shadow-none">
      {/* Mobile Bar (< md): Compact desk header with toggle button */}
      <div className="md:hidden flex items-center justify-between px-4 py-2.5 border-b border-sidebar-ink/15 bg-sidebar-bg">
        <div className="flex items-center gap-2">
          <Link href="/" className="flex items-center gap-1.5 focus:outline-2 focus:outline-accent">
            <SamagnaLogo variant="dark" size="sm" />
          </Link>
          <span className="text-[10px] font-mono uppercase tracking-wider text-accent-tint bg-sidebar-ink/10 border border-sidebar-ink/20 px-1.5 py-0.5 rounded-[2px]">
            {isCollection ? 'Forest District Collection' : 'Central Depôt Terminal'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setIsMobileExpanded(!isMobileExpanded)}
          className="p-1.5 rounded-[4px] border border-sidebar-ink/20 text-sidebar-ink hover:bg-sidebar-ink/10 focus:outline-2 focus:outline-accent"
          aria-label={isMobileExpanded ? 'Close desk menu' : 'Open desk menu'}
        >
          <Sliders size={16} strokeWidth={1.5} />
        </button>
      </div>

      {/* Desktop Top of Sidebar: Samagna Logo */}
      <div className="hidden md:block p-4 border-b border-sidebar-ink/15">
        <Link href="/" className="block focus:outline-2 focus:outline-accent focus:outline-offset-0">
          <SamagnaLogo variant="dark" size="sm" showTagline />
        </Link>
        <div className="mt-2.5 inline-block text-[10px] font-mono uppercase tracking-wider text-accent-tint bg-sidebar-ink/10 border border-sidebar-ink/20 px-1.5 py-0.5 rounded-[2px]">
          {isCollection ? 'Forest District Collection' : 'Central Depôt Terminal'}
        </div>
      </div>

      {/* Nav Items */}
      <nav className={cn('flex-1 px-2 py-4 space-y-1', !isMobileExpanded && 'hidden md:block')}>
        <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-ink/60">
          {isCollection ? 'Field Operations' : 'Depôt Operations'}
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const itemHash = item.href.includes('#') ? `#${item.href.split('#')[1]}` : '';
          const itemPath = item.href.split('#')[0];
          const isPathMatch = pathname === itemPath;

          const isItemActive = () => {
            if (!isPathMatch) return false;
            if (itemHash) {
              if (itemHash === '#shrinkage') {
                return currentHash === '#shrinkage' || currentHash === '#moisture';
              }
              return currentHash === itemHash;
            }
            if (isCollection) {
              return currentHash === '' || currentHash === '#aggregation';
            } else {
              return currentHash === '' || currentHash === '#reweigh';
            }
          };

          const isActive = isItemActive();

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => {
                if (itemHash) {
                  setCurrentHash(itemHash);
                } else {
                  setCurrentHash('');
                }
              }}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'group flex items-center justify-between rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all focus:outline-2 focus:outline-accent',
                isActive
                  ? 'bg-white/10 text-warm-white font-semibold ring-1 ring-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                  : 'text-sidebar-ink/70 hover:bg-white/[0.06] hover:text-sidebar-ink'
              )}
            >
              <div className="flex items-center gap-2.5">
                <Icon size={16} strokeWidth={1.5} className={cn(isActive ? 'text-terracotta' : 'text-sidebar-ink/40 group-hover:text-sidebar-ink/70')} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className="text-[10px] tabular-nums font-medium px-2 py-0.5 bg-white/10 text-cream/90 rounded-full">
                  {item.badge}
                </span>
              )}
              {item.count && (
                <span className="text-[10px] tabular-nums font-medium px-2 py-0.5 bg-white/10 text-cream/90 rounded-full">
                  {item.count}
                </span>
              )}
              {item.alert && (
                <span className="w-1.5 h-1.5 rounded-full bg-danger shrink-0" />
              )}
            </Link>
          );
        })}

        <div className="pt-4 px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-ink/60">
          System
        </div>
        <Link
          href="/design"
          aria-current={isDesignActive ? 'page' : undefined}
          className={cn(
            'flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-all focus:outline-2 focus:outline-accent',
            isDesignActive
              ? 'bg-white/10 text-warm-white font-semibold ring-1 ring-white/10'
              : 'text-sidebar-ink/70 hover:bg-white/[0.06] hover:text-sidebar-ink'
          )}
        >
          <Sliders size={16} strokeWidth={1.5} className="text-sidebar-ink/40" />
          <span>Design Tokens</span>
        </Link>
      </nav>

      {/* Footer: Demo Offline Switch & Manager Profile */}
      <div className={cn('p-3 border-t border-white/10 space-y-3', !isMobileExpanded && 'hidden md:block')}>
        {/* Offline Switch for Demo */}
        <div className="flex items-center justify-between p-2.5 rounded-lg border border-white/10 bg-white/[0.04]">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-sidebar-ink">
            {isOffline ? (
              <WifiOff size={16} strokeWidth={1.5} className="text-warning" />
            ) : (
              <Wifi size={16} strokeWidth={1.5} className="text-success" />
            )}
            <span>Network Link</span>
          </div>
          <button
            onClick={toggleOffline}
            aria-label="Toggle demo offline simulation"
            className={cn(
              'h-[24px] px-2 rounded-[3px] border text-[10px] font-mono uppercase tracking-wider font-semibold transition-colors',
              isOffline
                ? 'bg-warning/20 border-warning text-warning'
                : 'bg-sidebar-ink/10 border-sidebar-ink/20 text-sidebar-ink/70 hover:text-sidebar-ink'
            )}
          >
            {isOffline ? 'Offline' : 'Online'}
          </button>
        </div>

        {/* Manager User Stamp & Logout */}
        <div className="flex items-center justify-between gap-2 px-1 pt-1">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-terracotta/30 bg-terracotta/15 text-[10px] font-bold text-terracotta">
              {managerProfile.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}
            </span>
            <div className="min-w-0 text-[11px] leading-snug">
              <div className="truncate font-semibold text-sidebar-ink">{managerProfile.name}</div>
              <div className="truncate text-[10px] text-sidebar-ink/50">
                {managerProfile.id} · {managerProfile.center}
              </div>
            </div>
          </div>
          <button
            onClick={async () => {
              try {
                await fetch('/api/auth/logout', { method: 'POST' });
              } catch {}
              window.location.href = '/login?reason=loggedout';
            }}
            title="Log out"
            aria-label="Log out of manager session"
            className="rounded-lg p-1.5 text-sidebar-ink/50 transition-colors hover:bg-white/10 hover:text-danger"
          >
            <LogOut size={16} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </aside>
  );
};
