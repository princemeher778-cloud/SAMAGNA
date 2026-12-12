"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import {
  ProducePlate,
  type ProduceVisualKey,
} from "@/components/illustrations/ProducePlate";
import { useInterfacePreferences } from "@/components/preferences/InterfacePreferencesProvider";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { InformationRow } from "@/components/ui/InformationRow";
import type { CollectorRecord } from "@/data/community";

export interface CollectionDraftState {
  produceName: string;
  collectorName: string;
  collectionCentre: string;
  weightKg: string;
}

const VISUAL_PRODUCE_OPTIONS: {
  name: string;
  local: string;
  unit: string;
  visualKey: ProduceVisualKey;
}[] = [
  {
    name: "Wild Forest Honey",
    local: "Bana Mahu",
    unit: "kg",
    visualKey: "wild-forest-honey",
  },
  {
    name: "Natural Forest Tamarind",
    local: "Desi Tentuli",
    unit: "kg",
    visualKey: "forest-tamarind",
  },
  {
    name: "Sun-Dried Mahua",
    local: "Mahula Phula",
    unit: "kg",
    visualKey: "sun-dried-mahua",
  },
  {
    name: "Sal Seeds",
    local: "Sal Manji",
    unit: "kg",
    visualKey: "sal-seeds",
  },
];

interface EasyModeCollectionWizardProps {
  draft: CollectionDraftState;
  onChangeDraft: (next: CollectionDraftState) => void;
  onAddRecord: (record: CollectorRecord) => void;
  onDone: () => void;
}

export function EasyModeCollectionWizard({
  draft,
  onChangeDraft,
  onAddRecord,
  onDone,
}: EasyModeCollectionWizardProps) {
  const { messages } = useInterfacePreferences();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedOption =
    VISUAL_PRODUCE_OPTIONS.find((p) => p.name === draft.produceName) ??
    VISUAL_PRODUCE_OPTIONS[0];

  const handleStep2Next = () => {
    setError("");
    const num = Number(draft.weightKg);
    if (!draft.collectorName.trim()) {
      setError("Please enter the collector or SHG member name.");
      return;
    }
    if (!draft.weightKg || Number.isNaN(num) || num <= 0) {
      setError("Please enter a valid weight in kilograms (for example: 15).");
      return;
    }
    setStep(3);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    const numericWeight = Number(draft.weightKg);
    const lotNumber = Math.floor(220 + Math.random() * 700);
    const newRecord: CollectorRecord = {
      id: `demo-${Date.now()}`,
      collectorName: draft.collectorName.trim(),
      collectionCentre:
        draft.collectionCentre.trim() || "Village Collection Centre",
      produceName: draft.produceName,
      quantityCollected: `${numericWeight} kg`,
      verificationStatus: "Pending Verification",
      collectionDate: "Today (Demo)",
      lotCode: `SMG-DEMO-${lotNumber}`,
    };

    onAddRecord(newRecord);
    setIsSubmitting(false);
    setStep(4);
  };

  return (
    <section
      aria-labelledby="easy-wizard-heading"
      className="rounded-lg border border-canopy-800 bg-white p-5 sm:p-6"
    >
      <div className="border-b border-warm-border pb-4">
        <h2
          id="easy-wizard-heading"
          className="font-display text-2xl font-normal text-forest-950"
        >
          {messages.collectionFlow.heading}
        </h2>
        {/* 4-Step Progress Bar */}
        <ol className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
          {[
            { num: 1, label: messages.collectionFlow.step1 },
            { num: 2, label: messages.collectionFlow.step2 },
            { num: 3, label: messages.collectionFlow.step3 },
            { num: 4, label: messages.collectionFlow.step4 },
          ].map((s) => (
            <li
              key={s.num}
              className={`rounded px-2.5 py-1 ${
                step === s.num
                  ? "bg-forest-950 text-ivory-50"
                  : step > s.num
                    ? "bg-sage-100 text-forest-950"
                    : "bg-ivory-50 text-earth-600"
              }`}
            >
              {s.label}
            </li>
          ))}
        </ol>
      </div>

      {step === 1 && (
        <div className="mt-5 space-y-5">
          <p className="text-base font-medium text-forest-950">
            {messages.collectionFlow.pickProducePrompt}
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            {VISUAL_PRODUCE_OPTIONS.map((item) => {
              const selected = draft.produceName === item.name;
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() =>
                    onChangeDraft({ ...draft, produceName: item.name })
                  }
                  aria-pressed={selected}
                  className={`flex flex-col overflow-hidden rounded-lg border text-left transition-colors ${
                    selected
                      ? "border-2 border-forest-950 bg-sage-100"
                      : "border-warm-border bg-white hover:bg-ivory-50"
                  }`}
                >
                  <div className="aspect-[16/9] w-full border-b border-warm-border bg-ivory-50">
                    <ProducePlate
                      produceId={item.visualKey}
                      title={item.name}
                    />
                  </div>
                  <div className="p-4">
                    <p className="font-ui-heading text-base font-bold text-forest-950">
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-xs text-earth-600">
                      Local name: {item.local} &bull; Unit: {item.unit}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => setStep(2)}
            >
              {messages.collectionFlow.next}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="mt-5 space-y-5">
          <div className="flex items-center gap-3 rounded-md border border-warm-border bg-ivory-50 p-3">
            <div className="h-14 w-20 shrink-0 overflow-hidden rounded border border-warm-border bg-white">
              <ProducePlate
                produceId={selectedOption.visualKey}
                title={selectedOption.name}
              />
            </div>
            <div>
              <p className="text-xs font-semibold text-earth-600">
                Selected Produce
              </p>
              <p className="font-ui-heading text-base font-bold text-forest-950">
                {selectedOption.name} ({selectedOption.local})
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="easy-weight-kg"
              label={messages.collectionFlow.quantityLabel}
              hint="Unit: Kilograms (kg)"
              required
            >
              <div className="flex items-center gap-2">
                <input
                  id="easy-weight-kg"
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={draft.weightKg}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, weightKg: e.target.value })
                  }
                  placeholder="25"
                  className="min-h-[52px] w-full rounded-md border border-warm-border bg-white px-4 text-lg font-bold text-forest-950 tabular-nums focus:border-canopy-800 focus:outline-none"
                />
                <span className="inline-flex min-h-[52px] items-center rounded-md border border-warm-border bg-ivory-50 px-4 text-sm font-bold text-forest-950">
                  kg
                </span>
              </div>
            </FormField>

            <FormField
              id="easy-collector-name"
              label={messages.collectionFlow.collectorLabel}
              hint="Who collected this produce?"
              required
            >
              <input
                id="easy-collector-name"
                type="text"
                value={draft.collectorName}
                onChange={(e) =>
                  onChangeDraft({ ...draft, collectorName: e.target.value })
                }
                placeholder="e.g. Laxmi Majhi"
                className="min-h-[52px] w-full rounded-md border border-warm-border bg-white px-4 text-base text-forest-950 focus:border-canopy-800 focus:outline-none"
              />
            </FormField>
          </div>

          <FormField
            id="easy-centre-name"
            label={messages.collectionFlow.centreLabel}
          >
            <input
              id="easy-centre-name"
              type="text"
              value={draft.collectionCentre}
              onChange={(e) =>
                onChangeDraft({ ...draft, collectionCentre: e.target.value })
              }
              className="min-h-[48px] w-full rounded-md border border-warm-border bg-white px-4 text-sm text-forest-950 focus:border-canopy-800 focus:outline-none"
            />
          </FormField>

          {error && (
            <p
              role="alert"
              className="rounded-md border border-[#E5B4B0] bg-[#FCECEB] px-4 py-3 text-sm font-semibold text-[#7F231E]"
            >
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => setStep(1)}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {messages.collectionFlow.back}
            </Button>
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={handleStep2Next}
            >
              {messages.collectionFlow.next}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <p className="text-base font-medium text-forest-950">
            Please check your entry carefully before submitting:
          </p>

          <dl className="rounded-md border border-warm-border bg-ivory-50 px-4 py-1">
            <InformationRow label="Produce" value={draft.produceName} />
            <InformationRow label="Quantity" value={`${draft.weightKg} kg`} />
            <InformationRow
              label="Collector / Member"
              value={draft.collectorName.trim()}
            />
            <InformationRow
              label="Village Centre"
              value={
                draft.collectionCentre.trim() || "Village Collection Centre"
              }
            />
          </dl>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => setStep(2)}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {messages.collectionFlow.back}
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={isSubmitting}
              disabled={isSubmitting}
            >
              {isSubmitting
                ? messages.collectionFlow.submitting
                : messages.collectionFlow.submit}
            </Button>
          </div>
        </form>
      )}

      {step === 4 && (
        <div className="mt-5 rounded-md border border-[#A8CBB5] bg-[#E6F1EA] p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-6 w-6 shrink-0 text-[#14432C]"
              aria-hidden="true"
            />
            <div>
              <h3 className="font-ui-heading text-lg font-bold text-[#14432C]">
                {messages.collectionFlow.savedTitle}
              </h3>
              <p className="mt-1 text-sm text-[#14432C]">
                <strong>{draft.produceName}</strong> ({draft.weightKg} kg) from{" "}
                <strong>{draft.collectorName}</strong> is now marked as{" "}
                <strong>{messages.status.pendingVerification}</strong>.
              </p>
              <p className="mt-2 text-xs text-[#14432C]/85">
                {messages.collectionFlow.savedNote}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => {
                    onChangeDraft({ ...draft, weightKg: "" });
                    setStep(1);
                  }}
                >
                  {messages.collectionFlow.addAnother}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={onDone}
                >
                  {messages.easyCommunity.backToActions}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
