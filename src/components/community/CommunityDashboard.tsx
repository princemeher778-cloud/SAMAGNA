"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Menu, Sprout } from "lucide-react";
import {
  CommunitySidebar,
  type CommunityNavSection,
} from "@/components/community/CommunitySidebar";
import { SummaryCards } from "@/components/community/SummaryCards";
import { CollectionTracking } from "@/components/community/CollectionTracking";
import { MarketPricesSection } from "@/components/community/MarketPricesSection";
import { CollectorCardsSection } from "@/components/community/CollectorCardsSection";
import { CollectionAnalyticsChart } from "@/components/community/CollectionAnalyticsChart";
import {
  OrdersPanel,
  ProfilePanel,
  ShgDetailsPanel,
  SupportPanel,
} from "@/components/community/CommunitySubViews";
import { CommunityFooter } from "@/components/community/CommunityFooter";

const SECTION_TITLES: Record<
  CommunityNavSection,
  { title: string; subtitle: string }
> = {
  records: {
    title: "Community Collection Dashboard",
    subtitle:
      "Monitor produce collections, batch verification stages, demo market prices, and analytics.",
  },
  profile: {
    title: "My Profile",
    subtitle:
      "Illustrative gatherer and SHG coordinator profile details for the Community Portal.",
  },
  orders: {
    title: "My Orders & Allocations",
    subtitle:
      "Sample forest produce dispatch allocations linked to your community collective.",
  },
  shg: {
    title: "SHG Details",
    subtitle:
      "Self-Help Group cluster details, collection hub linkage, and settlement overview.",
  },
  support: {
    title: "Help & Support",
    subtitle:
      "Guidance, cluster desk contact placeholders, and collector assistance resources.",
  },
};

export function CommunityDashboard() {
  const [activeSection, setActiveSection] =
    useState<CommunityNavSection>("records");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const headerMeta = SECTION_TITLES[activeSection];

  return (
    <div className="flex min-h-screen bg-[#F7F9F7] text-earth-900">
      <CommunitySidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 border-b border-warm-border bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open community navigation"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-warm-border bg-cream-50 text-forest-950 transition-colors hover:bg-leaf-100 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-xl font-semibold text-forest-950 sm:text-2xl">
                    {headerMeta.title}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-leaf-100 px-2.5 py-0.5 text-[11px] font-semibold text-forest-900 ring-1 ring-sage-border">
                    <Sprout className="h-3 w-3 text-leaf-600" />
                    Demo Workspace
                  </span>
                </div>
                <p className="mt-0.5 hidden text-xs text-earth-600 sm:block">
                  {headerMeta.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {activeSection !== "records" && (
                <button
                  type="button"
                  onClick={() => setActiveSection("records")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-forest-900 px-3.5 py-2 text-xs font-semibold text-cream-50 transition-colors hover:bg-leaf-600"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Collection Records
                </button>
              )}
              <Link
                href="/"
                className="hidden rounded-xl border border-sage-border bg-cream-50 px-3.5 py-2 text-xs font-semibold text-forest-900 transition-colors hover:bg-leaf-100 sm:inline-flex"
              >
                SAMAGNA Home
              </Link>
            </div>
          </div>
        </header>

        {/* Main Dashboard Workspace */}
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {activeSection === "profile" && <ProfilePanel />}
          {activeSection === "orders" && <OrdersPanel />}
          {activeSection === "shg" && <ShgDetailsPanel />}
          {activeSection === "support" && <SupportPanel />}

          {activeSection === "records" && (
            <>
              <SummaryCards />
              <CollectionTracking />
              <MarketPricesSection />
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <CollectorCardsSection />
                </div>
                <div className="lg:col-span-5">
                  <CollectionAnalyticsChart />
                </div>
              </div>
            </>
          )}
        </main>

        <CommunityFooter />
      </div>
    </div>
  );
}
