"use client";

import { useState } from "react";
import { ArrowLeft, CheckCircle2, Circle, Clock3, HelpCircle } from "lucide-react";
import {
  SamagnaIllustration,
  type SamagnaIllustrationName,
} from "@/components/illustrations/SamagnaIllustrations";
import {
  EasyModeCollectionWizard,
  type CollectionDraftState,
} from "@/components/community/EasyModeCollectionWizard";
import { FirstTimeGuide } from "@/components/community/FirstTimeGuide";
import { useInterfacePreferences } from "@/components/preferences/InterfacePreferencesProvider";
import { Button } from "@/components/ui/Button";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import {
  DEMO_COLLECTOR_RECORDS,
  DEMO_TRACKING_BATCHES,
  FOREST_PRODUCE_MARKET_PRICES,
  type CollectorRecord,
} from "@/data/community";

type EasySubView = "home" | "record" | "prices" | "track" | "payments";

const JOURNEY_STAGES: {
  label: string;
  explanation: string;
  illustration: SamagnaIllustrationName;
}[] = [
  {
    label: "Collection",
    explanation: "Forest produce recorded at the village centre.",
    illustration: "collection",
  },
  {
    label: "Quality Check",
    explanation: "Weight, moisture, and cleanliness checked.",
    illustration: "quality",
  },
  {
    label: "Processing",
    explanation: "Sorted, dried, and packed safely by the SHG.",
    illustration: "sorting",
  },
  {
    label: "Ready for Market",
    explanation: "Stored safely and approved for buyers.",
    illustration: "marketplace",
  },
  {
    label: "Sold",
    explanation: "Delivered to buyer and payment settled.",
    illustration: "payments",
  },
];

/**
 * Maps existing 6-step TRACKING_STAGES index (0..5) onto the 5 Easy Mode stages (0..4).
 */
function mapBatchToJourneyIndex(currentStageIndex: number): number {
  if (currentStageIndex <= 1) return 0; // Submitted / Verified -> Collection
  if (currentStageIndex === 2) return 2; // SHG Aggregated -> Processing
  if (currentStageIndex === 3) return 1; // Quality Checked -> Quality Check
  if (currentStageIndex === 4) return 3; // Stored -> Ready for Market
  return 4; // Payment Processed -> Sold
}

interface EasyModeCommunityViewProps {
  addedRecords: CollectorRecord[];
  onAddRecord: (record: CollectorRecord) => void;
  draft: CollectionDraftState;
  onChangeDraft: (next: CollectionDraftState) => void;
}

export function EasyModeCommunityView({
  addedRecords,
  onAddRecord,
  draft,
  onChangeDraft,
}: EasyModeCommunityViewProps) {
  const { messages, guideDismissed, reopenGuide } = useInterfacePreferences();
  const [view, setView] = useState<EasySubView>("home");
  const [selectedBatchId, setSelectedBatchId] = useState(
    DEMO_TRACKING_BATCHES[0].batchId,
  );

  const allRecords = [...addedRecords, ...DEMO_COLLECTOR_RECORDS].slice(0, 6);
  const activeBatch =
    DEMO_TRACKING_BATCHES.find((b) => b.batchId === selectedBatchId) ??
    DEMO_TRACKING_BATCHES[0];
  const journeyIndex = mapBatchToJourneyIndex(activeBatch.currentStageIndex);

  const MAIN_ACTIONS: {
    key: Exclude<EasySubView, "home">;
    title: string;
    description: string;
    illustration: SamagnaIllustrationName;
  }[] = [
    {
      key: "record",
      title: messages.easyCommunity.recordTitle,
      description: messages.easyCommunity.recordDesc,
      illustration: "collection",
    },
    {
      key: "prices",
      title: messages.easyCommunity.pricesTitle,
      description: messages.easyCommunity.pricesDesc,
      illustration: "weighing",
    },
    {
      key: "track",
      title: messages.easyCommunity.trackTitle,
      description: messages.easyCommunity.trackDesc,
      illustration: "tracking",
    },
    {
      key: "payments",
      title: messages.easyCommunity.paymentsTitle,
      description: messages.easyCommunity.paymentsDesc,
      illustration: "payments",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Friendly Welcome Area */}
      <section className="rounded-lg border border-warm-border bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-2xl font-normal text-forest-950 sm:text-3xl">
              {messages.easyCommunity.greeting}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-earth-700 sm:text-base">
              {messages.easyCommunity.intro}
            </p>
          </div>
          {guideDismissed && (
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={reopenGuide}
              className="shrink-0"
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              {messages.easyCommunity.showGuide}
            </Button>
          )}
        </div>
      </section>

      <FirstTimeGuide />

      {view !== "home" && (
        <div>
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={() => setView("home")}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {messages.easyCommunity.backToActions}
          </Button>
        </div>
      )}

      {view === "record" && (
        <EasyModeCollectionWizard
          draft={draft}
          onChangeDraft={onChangeDraft}
          onAddRecord={onAddRecord}
          onDone={() => setView("home")}
        />
      )}

      {view === "prices" && (
        <section className="rounded-lg border border-warm-border bg-white p-5 sm:p-6">
          <h2 className="font-display text-2xl font-normal text-forest-950">
            {messages.easyCommunity.pricesTitle}
          </h2>
          <p className="mt-1 text-sm text-earth-600">
            Sample market prices per kilogram (demo reference).
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FOREST_PRODUCE_MARKET_PRICES.map((item) => (
              <article
                key={item.id}
                className="rounded-lg border border-warm-border bg-ivory-50 p-4"
              >
                <p className="font-ui-heading text-base font-bold text-forest-950">
                  {item.name}
                </p>
                <p className="mt-0.5 text-xs text-earth-600">{item.localNote}</p>
                <p className="mt-3 font-display text-2xl text-canopy-800 tabular-nums">
                  {item.demoPrice}
                </p>
                <p className="mt-1 text-xs font-medium text-earth-700">
                  {item.unit} &bull; {item.grade}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {view === "track" && (
        <section className="rounded-lg border border-warm-border bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-3 border-b border-warm-border pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-normal text-forest-950">
                {messages.easyCommunity.trackTitle}
              </h2>
              <p className="mt-1 text-sm text-earth-600">
                Follow your produce from collection to buyer sale.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {DEMO_TRACKING_BATCHES.map((b) => (
                <Button
                  key={b.batchId}
                  type="button"
                  size="sm"
                  variant={b.batchId === activeBatch.batchId ? "primary" : "secondary"}
                  onClick={() => setSelectedBatchId(b.batchId)}
                >
                  {b.produce}
                </Button>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-md border border-warm-border bg-ivory-50 p-4 text-sm">
            <strong className="text-forest-950">{activeBatch.produce}</strong>{" "}
            ({activeBatch.quantity}) &bull; {activeBatch.shgName} &bull;{" "}
            <span className="font-mono text-xs">{activeBatch.batchId}</span>
          </div>

          <ol className="mt-5 grid gap-3 sm:grid-cols-5">
            {JOURNEY_STAGES.map((stage, idx) => {
              const completed = idx < journeyIndex;
              const current = idx === journeyIndex;
              return (
                <li
                  key={stage.label}
                  className={`flex flex-col justify-between rounded-lg border p-4 ${
                    current
                      ? "border-canopy-800 bg-sage-100"
                      : completed
                        ? "border-[#A8CBB5] bg-[#E6F1EA]"
                        : "border-warm-border bg-white"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <SamagnaIllustration
                        name={stage.illustration}
                        className="h-12 w-12"
                      />
                      {completed ? (
                        <CheckCircle2
                          className="h-5 w-5 text-[#14432C]"
                          aria-label="Completed"
                        />
                      ) : current ? (
                        <Clock3
                          className="h-5 w-5 text-canopy-800"
                          aria-label="Current stage"
                        />
                      ) : (
                        <Circle
                          className="h-5 w-5 text-earth-600"
                          aria-label="Upcoming stage"
                        />
                      )}
                    </div>
                    <h3 className="mt-3 font-ui-heading text-sm font-bold text-forest-950">
                      {stage.label}
                    </h3>
                    <p className="mt-1 text-xs text-earth-700">
                      {stage.explanation}
                    </p>
                  </div>
                  <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-forest-950">
                    {completed
                      ? "Completed"
                      : current
                        ? "Happening Now"
                        : "Waiting"}
                  </p>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {view === "payments" && (
        <section className="rounded-lg border border-warm-border bg-white p-5 sm:p-6">
          <h2 className="font-display text-2xl font-normal text-forest-950">
            {messages.easyCommunity.paymentsHeading}
          </h2>
          <p className="mt-1 text-sm text-earth-600">
            Sample settlement status for your Self-Help Group batches (demo data).
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-warm-border bg-ivory-50 p-5">
              <StatusIndicator tone="success" label="Payment Settled (Demo)" />
              <p className="mt-3 font-ui-heading text-base font-bold text-forest-950">
                Natural Forest Tamarind (310 kg)
              </p>
              <p className="mt-1 text-sm text-earth-700">
                Kalinga Forest Collective &bull; Batch SMG-DEMO-198
              </p>
            </div>
            <div className="rounded-lg border border-warm-border bg-ivory-50 p-5">
              <StatusIndicator tone="warning" label={messages.status.pendingVerification} />
              <p className="mt-3 font-ui-heading text-base font-bold text-forest-950">
                Wild Forest Honey (64 kg)
              </p>
              <p className="mt-1 text-sm text-earth-700">
                Banadurga Mahila SHG &bull; Quality check completed
              </p>
            </div>
          </div>
        </section>
      )}

      {view === "home" && (
        <>
          {/* 4 Large Picture-Supported Main Actions */}
          <section aria-labelledby="easy-main-actions">
            <h2
              id="easy-main-actions"
              className="font-ui-heading text-base font-bold text-forest-950"
            >
              {messages.easyCommunity.actionsHeading}
            </h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {MAIN_ACTIONS.map((action) => (
                <button
                  key={action.key}
                  type="button"
                  onClick={() => setView(action.key)}
                  className="flex min-h-[136px] items-center gap-4 rounded-lg border border-warm-border bg-white p-5 text-left transition-colors hover:border-canopy-800 hover:bg-ivory-50"
                >
                  <SamagnaIllustration
                    name={action.illustration}
                    className="h-20 w-20 shrink-0"
                  />
                  <div>
                    <h3 className="font-display text-2xl font-normal text-forest-950">
                      {action.title}
                    </h3>
                    <p className="mt-1 text-sm text-earth-700">
                      {action.description}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Recent Collection Records */}
          <section className="rounded-lg border border-warm-border bg-white p-5 sm:p-6">
            <h2 className="font-ui-heading text-lg font-bold text-forest-950">
              {messages.easyCommunity.recentHeading}
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {allRecords.map((rec) => (
                <article
                  key={rec.id}
                  className="rounded-md border border-warm-border bg-ivory-50 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-ui-heading text-sm font-bold text-forest-950">
                      {rec.produceName}
                    </h3>
                    <StatusIndicator
                      tone={
                        rec.verificationStatus === "Approved"
                          ? "success"
                          : rec.verificationStatus === "Quality Checked"
                            ? "info"
                            : "warning"
                      }
                      label={
                        rec.verificationStatus === "Pending Verification"
                          ? messages.status.pendingVerification
                          : rec.verificationStatus === "Approved"
                            ? messages.status.approved
                            : messages.status.qualityChecked
                      }
                    />
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-forest-950 tabular-nums">
                    {rec.quantityCollected}
                  </p>
                  <p className="mt-0.5 text-xs text-earth-700">
                    {rec.collectorName} &bull; {rec.collectionCentre}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* Latest Payment & Community Information */}
          <div className="grid gap-4 md:grid-cols-2">
            <section className="rounded-lg border border-warm-border bg-white p-5">
              <h2 className="font-ui-heading text-base font-bold text-forest-950">
                {messages.easyCommunity.paymentsHeading}
              </h2>
              <p className="mt-2 text-sm text-earth-700">
                19 demo lots cleared for settlement. 4 new lots are waiting for
                centre approval.
              </p>
            </section>
            <section className="rounded-lg border border-warm-border bg-white p-5">
              <h2 className="font-ui-heading text-base font-bold text-forest-950">
                {messages.easyCommunity.communityHeading}
              </h2>
              <p className="mt-2 text-sm text-earth-700">
                Banadurga Mahila SHG &amp; Phulbani Village Collection Centre
                (Demo Cluster).
              </p>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
