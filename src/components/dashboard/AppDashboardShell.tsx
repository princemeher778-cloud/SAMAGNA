"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Home,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import { SamagnaLogo } from "@/components/brand/SamagnaLogo";
import { useAuthPreview } from "@/components/auth/AuthPreviewProvider";
import { getCommunityById, getDashboardPathForRole, ROLE_DEFINITIONS } from "@/data/roles";
import { clearDemoPreviewCookie } from "@/lib/auth/demo-preview";
import type { UserRole } from "@/types/auth";

interface AppDashboardShellProps {
  role: UserRole | null;
  activeNavId: string;
  onSelectNavId?: (navId: string) => void;
  pageTitle: string;
  pageSubtitle: string;
  children: ReactNode;
}

export function AppDashboardShell({
  role,
  activeNavId,
  onSelectNavId,
  pageTitle,
  pageSubtitle,
  children,
}: AppDashboardShellProps) {
  const router = useRouter();
  const { session, signOut } = useAuthPreview();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [mobileOpen]);

  const roleDef = role ? ROLE_DEFINITIONS[role] : null;
  const community = getCommunityById(session?.selectedCommunityId);
  const approvedDashboardHref = session?.approvedRole
    ? getDashboardPathForRole(session.approvedRole)
    : "/onboarding";

  const handleLogout = async () => {
    clearDemoPreviewCookie();
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      signOut();
      router.push("/login");
      router.refresh();
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#0B2219] px-4 py-6 text-cream-50">
      <div>
        <div className="flex items-center justify-between border-b border-white/10 px-2 pb-5">
          <SamagnaLogo variant="light" showSubtitle size="sm" href="/" />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation drawer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-cream-100/75 hover:bg-white/10 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Logged-in Identity Card inside Sidebar */}
        <div className="mt-5 rounded-2xl border border-white/10 bg-[#112E22] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-semibold text-white">
              {session?.fullName ?? "SAMAGNA Member"}
            </span>
            <span className="shrink-0 rounded-md bg-leaf-600/35 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-leaf-200">
              PREVIEW
            </span>
          </div>
          <p className="mt-1 truncate text-xs text-cream-100/70">
            {community?.title ?? "Community Unselected"}
          </p>
          <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-forest-950/80 px-2.5 py-1 font-mono text-[10px] font-semibold text-leaf-200 ring-1 ring-leaf-200/20">
            <ShieldCheck className="h-3 w-3 text-leaf-500" />
            {roleDef ? roleDef.role : session?.approvedRole ?? "UNVERIFIED"}
          </div>
        </div>

        {/* Role-Permitted Navigation */}
        <p className="mt-6 px-3 text-[11px] font-semibold uppercase tracking-[0.15em] text-leaf-200/70">
          {roleDef ? `${roleDef.shortLabel} Menu` : "Account Menu"}
        </p>

        <nav aria-label="Role Dashboard Navigation" className="mt-2.5 space-y-1">
          {roleDef &&
            roleDef.navItems.map((item) => {
              const isActive = activeNavId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectNavId?.(item.id);
                    setMobileOpen(false);
                  }}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-leaf-600 text-white shadow-sm ring-1 ring-leaf-200/25"
                      : "text-cream-100/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  {isActive && <ChevronRight className="h-4 w-4 shrink-0" />}
                </button>
              );
            })}

          {!roleDef && (
            <Link
              href={approvedDashboardHref}
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-cream-100/80 hover:bg-white/10 hover:text-white"
            >
              <span>My Role Workspace</span>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </Link>
          )}
        </nav>
      </div>

      {/* Shared Account Controls */}
      <div className="mt-6 space-y-1.5 border-t border-white/10 pt-4">
        <Link
          href="/dashboard/profile"
          onClick={() => setMobileOpen(false)}
          className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
            activeNavId === "account-profile"
              ? "bg-leaf-600 text-white"
              : "text-cream-100/80 hover:bg-white/10 hover:text-white"
          }`}
        >
          <Settings className="h-4 w-4 shrink-0" />
          <span>Profile &amp; Account Settings</span>
        </Link>

        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-cream-100/80 transition-colors hover:bg-white/10 hover:text-white"
        >
          <Home className="h-4 w-4 shrink-0" />
          <span>SAMAGNA Homepage</span>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-red-200 transition-colors hover:bg-red-500/15 hover:text-white"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F9F7] text-earth-900">
      <aside className="hidden w-72 shrink-0 border-r border-forest-950/15 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {sidebarContent}
        </div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard Navigation Drawer"
        >
          <div
            className="fixed inset-0 bg-forest-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] overflow-y-auto shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Application Navigation */}
        <header className="sticky top-0 z-30 border-b border-warm-border bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open role navigation"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-warm-border bg-cream-50 text-forest-950 hover:bg-leaf-100 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="font-display text-lg font-semibold text-forest-950 sm:text-2xl">
                  {pageTitle}
                </h1>
                <p className="hidden text-xs text-earth-600 sm:block">
                  {pageSubtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="hidden text-right md:block">
                <p className="text-xs font-semibold text-forest-950">
                  {session?.fullName ?? "Preview User"}
                </p>
                <p className="text-[11px] text-leaf-700">
                  {community?.title ?? "No community"} &bull;{" "}
                  <span className="font-mono">
                    {roleDef?.shortLabel ?? "Account"}
                  </span>
                </p>
              </div>

              <Link
                href="/dashboard/profile"
                className="rounded-xl border border-sage-border bg-cream-50 px-3 py-2 text-xs font-semibold text-forest-900 hover:bg-leaf-100"
              >
                Profile
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest-900 px-3 py-2 text-xs font-semibold text-cream-50 hover:bg-leaf-600"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
