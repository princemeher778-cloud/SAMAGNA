"use client";

import { ArrowRight } from "lucide-react";
import {
  SamagnaIllustration,
  type SamagnaIllustrationName,
} from "@/components/illustrations/SamagnaIllustrations";

export type QuickActionKey = "record" | "prices" | "track" | "payments";

interface QuickActionItem {
  key: QuickActionKey;
  title: string;
  description: string;
  buttonLabel: string;
  illustration: SamagnaIllustrationName;
}

const QUICK_ACTIONS: QuickActionItem[] = [
  {
    key: "record",
    title: "Record Collection",
    description: "Add newly collected forest produce.",
    buttonLabel: "Add Collection",
    illustration: "collection",
  },
  {
    key: "prices",
    title: "Check Market Prices",
    description: "See current available price information.",
    buttonLabel: "View Prices",
    illustration: "marketplace",
  },
  {
    key: "track",
    title: "Track Produce",
    description: "See where your collected products have reached.",
    buttonLabel: "Track Batch",
    illustration: "tracking",
  },
  {
    key: "payments",
    title: "View Payments",
    description: "Check payment records and status.",
    buttonLabel: "Check Payments",
    illustration: "payments",
  },
];

interface QuickActionsStripProps {
  onSelectAction: (key: QuickActionKey) => void;
}

export function QuickActionsStrip({ onSelectAction }: QuickActionsStripProps) {
  return (
    <section aria-labelledby="quick-actions-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="quick-actions-heading"
            className="font-ui-heading text-base font-bold text-forest-950 sm:text-lg"
          >
            What would you like to do?
          </h2>
          <p className="text-sm text-earth-600">
            Choose an action below to get started quickly.
          </p>
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {QUICK_ACTIONS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelectAction(item.key)}
            className="group flex min-h-[144px] flex-col justify-between rounded-lg border border-warm-border bg-white p-4 text-left transition-colors hover:border-canopy-800 hover:bg-ivory-50"
          >
            <div className="flex items-start gap-3.5">
              <SamagnaIllustration
                name={item.illustration}
                className="h-14 w-14 shrink-0"
              />
              <div>
                <h3 className="font-ui-heading text-base font-bold text-forest-950">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-earth-700">
                  {item.description}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-warm-border pt-3 text-xs font-semibold text-canopy-800">
              <span>{item.buttonLabel}</span>
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
