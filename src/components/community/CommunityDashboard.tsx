"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ClipboardList,
  HelpCircle,
  Menu,
  PackageCheck,
  PlusCircle,
  UsersRound,
} from "lucide-react";
import {
  CommunitySidebar,
  type CommunityNavSection,
} from "@/components/community/CommunitySidebar";
import { EasyModeCommunityView } from "@/components/community/EasyModeCommunityView";
import type { CollectionDraftState } from "@/components/community/EasyModeCollectionWizard";
import { SummaryCards } from "@/components/community/SummaryCards";
import {
  QuickActionsStrip,
  type QuickActionKey,
} from "@/components/community/QuickActionsStrip";
import { RecordCollectionForm } from "@/components/community/RecordCollectionForm";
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
import { useInterfacePreferences } from "@/components/preferences/InterfacePreferencesProvider";
import { ModeAndLanguageSwitcher } from "@/components/preferences/ModeAndLanguageSwitcher";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import type { CollectorRecord } from "@/data/community";

const SECTION_TITLES: Record<
  CommunityNavSection,
  { title: string; subtitle: string }
> = {
  records: {
    title: "Community Portal",
    subtitle:
      "Record forest produce, check market prices, follow your batches, and view payment status.",
  },
  profile: {
    title: "My Profile & Mode",
    subtitle: "Your collector details, interface mode, and language.",
  },
  orders: {
    title: "My Orders & Dispatch",
    subtitle: "Produce batches requested by buyers and centres.",
  },
  shg: {
    title: "SHG & Payment Details",
    subtitle: "Self-Help Group details, linked centre, and settlement status.",
  },
  support: {
    title: "Help & Support",
    subtitle: "Get help with weighing, quality checks, or payments.",
  },
};

export function CommunityDashboard() {
  const { mode } = useInterfacePreferences();
  const [activeSection, setActiveSection] =
    useState<CommunityNavSection>("records");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showRecordForm, setShowRecordForm] = useState(false);
  const [addedRecords, setAddedRecords] = useState<CollectorRecord[]>([]);
  const [draftCollection, setDraftCollection] = useState<CollectionDraftState>({
    produceName: "Wild Forest Honey",
    collectorName: "",
    collectionCentre: "Phulbani Village Centre",
    weightKg: "",
  });

  const headerMeta = SECTION_TITLES[activeSection];

  const handleQuickAction = (key: QuickActionKey) => {
    if (key === "record") {
      setActiveSection("records");
      setShowRecordForm(true);
      return;
    }
    if (key === "prices") {
      setActiveSection("records");
      document
        .getElementById("market-prices-heading")
        ?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (key === "track") {
      setActiveSection("records");
      document
        .getElementById("collection-tracking-heading")
        ?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (key === "payments") {
      setActiveSection("shg");
    }
  };

  return (
    <div className="flex min-h-screen bg-ivory-50 pb-20 text-forest-950 lg:pb-0">
      <CommunitySidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 border-b border-warm-border bg-white">
          <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open community menu"
                className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-warm-border bg-ivory-50 text-forest-950 hover:bg-sand-100 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-xl font-normal text-forest-950 sm:text-2xl">
                    {headerMeta.title}
                  </h1>
                  <StatusIndicator tone="info" label="Demo Data" />
                </div>
                <p className="mt-0.5 hidden text-xs text-earth-600 sm:block">
                  {headerMeta.subtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <ModeAndLanguageSwitcher compact />
              {activeSection !== "records" && (
                <button
                  type="button"
                  onClick={() => setActiveSection("records")}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-forest-950 px-3.5 py-2 text-xs font-semibold text-ivory-50 hover:bg-canopy-800"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Back to Records
                </button>
              )}
              <Link
                href="/"
                className="hidden min-h-[40px] items-center rounded-md border border-warm-border bg-ivory-50 px-3.5 py-2 text-xs font-semibold text-forest-950 hover:bg-sand-100 sm:inline-flex"
              >
                SAMAGNA Home
              </Link>
            </div>
          </div>
        </header>

        {/* Main Dashboard Workspace */}
        <main className="mx-auto w-full max-w-[1240px] flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {activeSection === "profile" && (
            <div className="space-y-6">
              <section className="rounded-lg border border-warm-border bg-white p-5 sm:p-6">
                <h2 className="font-ui-heading text-base font-bold text-forest-950">
                  Interface Mode &amp; Language
                </h2>
                <p className="mt-1 text-sm text-earth-600">
                  Switch between Easy Mode (large pictures and simple steps) and
                  Standard Mode (full tables and reports) without losing your
                  work.
                </p>
                <div className="mt-4">
                  <ModeAndLanguageSwitcher showDescriptions />
                </div>
              </section>
              <ProfilePanel />
            </div>
          )}
          {activeSection === "orders" && <OrdersPanel />}
          {activeSection === "shg" && <ShgDetailsPanel />}
          {activeSection === "support" && <SupportPanel />}

          {activeSection === "records" && mode === "easy" && (
            <EasyModeCommunityView
              addedRecords={addedRecords}
              onAddRecord={(rec) => setAddedRecords((prev) => [rec, ...prev])}
              draft={draftCollection}
              onChangeDraft={setDraftCollection}
            />
          )}

          {activeSection === "records" && mode === "standard" && (
            <>
              <QuickActionsStrip onSelectAction={handleQuickAction} />

              {showRecordForm && (
                <RecordCollectionForm
                  onAddRecord={(rec) =>
                    setAddedRecords((prev) => [rec, ...prev])
                  }
                  onClose={() => setShowRecordForm(false)}
                />
              )}

              {addedRecords.length > 0 && (
                <section
                  aria-label="Recently Added Demo Collections"
                  className="rounded-lg border border-[#A8CBB5] bg-white p-4 sm:p-5"
                >
                  <h2 className="font-ui-heading text-sm font-bold text-forest-950">
                    Added by You Today ({addedRecords.length})
                  </h2>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {addedRecords.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-md border border-warm-border bg-ivory-50 p-3.5 text-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-bold text-forest-950">
                            {item.produceName}
                          </span>
                          <StatusIndicator
                            tone="warning"
                            label="Waiting for Approval"
                          />
                        </div>
                        <p className="mt-1 text-xs text-earth-700">
                          {item.collectorName} &bull; {item.quantityCollected}
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-earth-600">
                          {item.lotCode} &bull; {item.collectionCentre}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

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

      {/* Mobile Bottom Navigation (44px+ touch targets) */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-warm-border bg-white lg:hidden"
      >
        <button
          type="button"
          onClick={() => setActiveSection("records")}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold ${
            activeSection === "records"
              ? "bg-ivory-50 text-forest-950"
              : "text-earth-600"
          }`}
        >
          <ClipboardList className="h-4 w-4" aria-hidden="true" />
          <span>Records</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveSection("records");
            setShowRecordForm(true);
          }}
          className="flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold text-canopy-800"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          <span>Add</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSection("orders")}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold ${
            activeSection === "orders"
              ? "bg-ivory-50 text-forest-950"
              : "text-earth-600"
          }`}
        >
          <PackageCheck className="h-4 w-4" aria-hidden="true" />
          <span>Orders</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSection("shg")}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold ${
            activeSection === "shg"
              ? "bg-ivory-50 text-forest-950"
              : "text-earth-600"
          }`}
        >
          <UsersRound className="h-4 w-4" aria-hidden="true" />
          <span>SHG</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSection("support")}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold ${
            activeSection === "support"
              ? "bg-ivory-50 text-forest-950"
              : "text-earth-600"
          }`}
        >
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
          <span>Help</span>
        </button>
      </nav>
    </div>
  );
}
