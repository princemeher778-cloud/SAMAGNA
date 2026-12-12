"use client";

import { useState } from "react";
import { ArrowRight, HelpCircle, X } from "lucide-react";
import {
  SamagnaIllustration,
  type SamagnaIllustrationName,
} from "@/components/illustrations/SamagnaIllustrations";
import { useInterfacePreferences } from "@/components/preferences/InterfacePreferencesProvider";
import { Button } from "@/components/ui/Button";

const STEP_ILLUSTRATIONS: SamagnaIllustrationName[] = [
  "collection",
  "weighing",
  "marketplace",
  "verification",
];

export function FirstTimeGuide() {
  const { guideDismissed, dismissGuide, messages } =
    useInterfacePreferences();
  const [stepIndex, setStepIndex] = useState(0);

  if (guideDismissed) {
    return null;
  }

  const steps = messages.guide.steps;
  const current = steps[stepIndex] ?? steps[0];
  const isLast = stepIndex >= steps.length - 1;
  const illustration = STEP_ILLUSTRATIONS[stepIndex] ?? "collection";

  return (
    <aside
      aria-label="First-Time User Guide"
      className="rounded-lg border border-canopy-800 bg-sage-100 p-4 sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <SamagnaIllustration
            name={illustration}
            className="h-14 w-14 shrink-0"
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-canopy-800">
                <HelpCircle className="h-3 w-3" aria-hidden="true" />
                {stepIndex + 1} / {steps.length}
              </span>
              <h2 className="font-ui-heading text-base font-bold text-forest-950">
                {current.title}
              </h2>
            </div>
            <p className="mt-1 text-sm text-forest-950">{current.body}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setStepIndex(0);
              dismissGuide();
            }}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            {messages.guide.skip}
          </Button>
          {isLast ? (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => {
                setStepIndex(0);
                dismissGuide();
              }}
            >
              {messages.guide.done}
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setStepIndex((prev) => prev + 1)}
            >
              {messages.guide.next}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
    </aside>
  );
}
