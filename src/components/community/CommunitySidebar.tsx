"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  ClipboardList,
  HelpCircle,
  Home,
  PackageCheck,
  User,
  UsersRound,
  X,
} from "lucide-react";
import { SamagnaLogo } from "@/components/brand/SamagnaLogo";

export type CommunityNavSection =
  | "records"
  | "profile"
  | "orders"
  | "shg"
  | "support";

interface CommunitySidebarProps {
  activeSection: CommunityNavSection;
  onSelectSection: (section: CommunityNavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const DASHBOARD_ITEMS: {
  id: CommunityNavSection;
  label: string;
  icon: typeof ClipboardList;
}[] = [
  { id: "profile", label: "My Profile", icon: User },
  { id: "records", label: "Collection Records", icon: ClipboardList },
  { id: "orders", label: "My Orders", icon: PackageCheck },
  { id: "shg", label: "SHG Details", icon: UsersRound },
  { id: "support", label: "Help & Support", icon: HelpCircle },
];

export function CommunitySidebar({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
}: CommunitySidebarProps) {
  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseMobile();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleSelect = (section: CommunityNavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#0B2219] px-4 py-6 text-cream-50">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between px-2 pb-6 border-b border-white/10">
          <SamagnaLogo variant="light" showSubtitle size="sm" href="/" />
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-cream-100/70 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-6 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-leaf-200/70">
          Community Portal
        </p>

        {/* Primary Sidebar Navigation */}
        <nav aria-label="Community Dashboard Navigation" className="mt-3 space-y-1.5">
          <Link
            href="/"
            onClick={onCloseMobile}
            className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-cream-100/80 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Home className="h-4 w-4 shrink-0 text-leaf-200/80" />
            <span>Home</span>
          </Link>

          {DASHBOARD_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-all ${
                  isActive
                    ? "bg-leaf-600 text-white shadow-sm ring-1 ring-leaf-200/30"
                    : "text-cream-100/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? "text-white" : "text-leaf-200/80"
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Demo Workspace Status Card */}
      <div className="mt-8 rounded-2xl border border-white/10 bg-[#112F23] p-4">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-leaf-500" aria-hidden="true" />
          <span className="text-xs font-semibold text-white">
            Demo Preview Mode
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-cream-100/70">
          Showing illustrative community records and prices. Backend sync is not
          connected yet.
        </p>
        <Link
          href="/#portals"
          onClick={onCloseMobile}
          className="mt-3 inline-flex text-xs font-semibold text-leaf-200 hover:text-white"
        >
          Switch Portal &rarr;
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-forest-950/15 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile / Tablet Slide-over Sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Community Navigation Drawer"
        >
          <div
            className="fixed inset-0 bg-forest-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-72 max-w-[82vw] overflow-y-auto shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
