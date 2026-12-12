"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, X } from "lucide-react";
import { SamagnaIllustration } from "@/components/illustrations/SamagnaIllustrations";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { InformationRow } from "@/components/ui/InformationRow";
import type { CollectorRecord } from "@/data/community";

const PRODUCE_OPTIONS = [
  { name: "Wild Forest Honey", local: "Bana Mahu", unit: "kg" },
  { name: "Sun-Dried Mahua", local: "Mahula Phula", unit: "kg" },
  { name: "Natural Forest Tamarind", local: "Desi Tentuli", unit: "kg" },
  { name: "Sal Seeds", local: "Sal Manji", unit: "kg" },
  { name: "Harida & Bahada", local: "Myrobalan", unit: "kg" },
];

interface RecordCollectionFormProps {
  onAddRecord: (record: CollectorRecord) => void;
  onClose: () => void;
}

export function RecordCollectionForm({
  onAddRecord,
  onClose,
}: RecordCollectionFormProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [produceName, setProduceName] = useState(PRODUCE_OPTIONS[0].name);
  const [collectorName, setCollectorName] = useState("");
  const [collectionCentre, setCollectionCentre] = useState(
    "Phulbani Village Centre",
  );
  const [weightKg, setWeightKg] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleNextToReview = () => {
    setError("");
    const numericWeight = Number(weightKg);
    if (!collectorName.trim()) {
      setError("Please enter the collector or SHG member name.");
      return;
    }
    if (!weightKg || Number.isNaN(numericWeight) || numericWeight <= 0) {
      setError("Please enter a valid weight in kilograms (for example: 15).");
      return;
    }
    setStep(3);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericWeight = Number(weightKg);
    const lotNumber = Math.floor(220 + Math.random() * 700);
    const newRecord: CollectorRecord = {
      id: `demo-${Date.now()}`,
      collectorName: collectorName.trim(),
      collectionCentre: collectionCentre.trim() || "Village Collection Centre",
      produceName,
      quantityCollected: `${numericWeight} kg`,
      verificationStatus: "Pending Verification",
      collectionDate: "Today (Demo)",
      lotCode: `SMG-DEMO-${lotNumber}`,
    };

    onAddRecord(newRecord);
    setSubmitted(true);
  };

  return (
    <section
      aria-labelledby="record-collection-heading"
      className="rounded-lg border border-canopy-800 bg-white p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-4 border-b border-warm-border pb-4">
        <div className="flex items-center gap-3.5">
          <SamagnaIllustration
            name="collection"
            className="h-12 w-12 shrink-0"
          />
          <div>
            <h2
              id="record-collection-heading"
              className="font-ui-heading text-lg font-bold text-forest-950"
            >
              Record New Collection
            </h2>
            <p className="text-sm text-earth-600">
              Add the produce collected by your group in 3 simple steps.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close record collection form"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-warm-border text-earth-700 hover:bg-ivory-50"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {submitted ? (
        <div className="mt-5 rounded-md border border-[#A8CBB5] bg-[#E6F1EA] p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-[#14432C]"
              aria-hidden="true"
            />
            <div>
              <h3 className="font-ui-heading text-base font-bold text-[#14432C]">
                Collection saved to demo list
              </h3>
              <p className="mt-1 text-sm text-[#14432C]">
                <strong>{produceName}</strong> ({weightKg} kg) from{" "}
                <strong>{collectorName}</strong> is now marked as{" "}
                <strong>Waiting for Approval</strong>.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => {
                    setSubmitted(false);
                    setStep(1);
                    setWeightKg("");
                  }}
                >
                  Add Another Collection
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={onClose}
                >
                  Done
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* 3-Step Indicator */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-earth-600">
            <span
              className={`rounded px-2.5 py-1 ${
                step === 1
                  ? "bg-forest-950 text-ivory-50"
                  : "bg-sand-100 text-forest-950"
              }`}
            >
              1. Select Produce
            </span>
            <span aria-hidden="true">&rarr;</span>
            <span
              className={`rounded px-2.5 py-1 ${
                step === 2
                  ? "bg-forest-950 text-ivory-50"
                  : "bg-sand-100 text-forest-950"
              }`}
            >
              2. Enter Weight &amp; Name
            </span>
            <span aria-hidden="true">&rarr;</span>
            <span
              className={`rounded px-2.5 py-1 ${
                step === 3
                  ? "bg-forest-950 text-ivory-50"
                  : "bg-sand-100 text-forest-950"
              }`}
            >
              3. Review &amp; Submit
            </span>
          </div>

          {step === 1 && (
            <div className="space-y-4">
              <p className="text-sm font-medium text-forest-950">
                Tap the forest produce your group collected today:
              </p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {PRODUCE_OPTIONS.map((item) => {
                  const selected = produceName === item.name;
                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => setProduceName(item.name)}
                      className={`flex min-h-[68px] flex-col justify-center rounded-md border p-3.5 text-left transition-colors ${
                        selected
                          ? "border-forest-950 bg-sage-100"
                          : "border-warm-border bg-ivory-50 hover:bg-sand-100"
                      }`}
                    >
                      <span className="font-ui-heading text-sm font-bold text-forest-950">
                        {item.name}
                      </span>
                      <span className="mt-0.5 text-xs text-earth-600">
                        Local name: {item.local}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => setStep(2)}
                >
                  Next: Enter Weight
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="rounded-md border border-warm-border bg-ivory-50 px-3.5 py-2.5 text-sm">
                Selected produce:{" "}
                <strong className="text-forest-950">{produceName}</strong>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  id="collector-name"
                  label="Collector or SHG Member Name"
                  hint="Who brought this produce?"
                  required
                >
                  <input
                    id="collector-name"
                    type="text"
                    value={collectorName}
                    onChange={(e) => setCollectorName(e.target.value)}
                    placeholder="e.g. Laxmi Majhi"
                    className="min-h-[44px] w-full rounded-md border border-warm-border bg-white px-3.5 text-sm text-forest-950 focus:border-canopy-800 focus:outline-none"
                  />
                </FormField>

                <FormField
                  id="collection-weight"
                  label="Weight in Kilograms (kg)"
                  hint="Enter the weight shown on the scale"
                  required
                >
                  <input
                    id="collection-weight"
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    placeholder="e.g. 25"
                    className="min-h-[44px] w-full rounded-md border border-warm-border bg-white px-3.5 text-sm text-forest-950 tabular-nums focus:border-canopy-800 focus:outline-none"
                  />
                </FormField>
              </div>

              <FormField
                id="collection-centre"
                label="Village Collection Centre"
                hint="Where was this produce weighed?"
              >
                <input
                  id="collection-centre"
                  type="text"
                  value={collectionCentre}
                  onChange={(e) => setCollectionCentre(e.target.value)}
                  className="min-h-[44px] w-full rounded-md border border-warm-border bg-white px-3.5 text-sm text-forest-950 focus:border-canopy-800 focus:outline-none"
                />
              </FormField>

              {error && (
                <p
                  role="alert"
                  className="rounded-md border border-[#E5B4B0] bg-[#FCECEB] px-3.5 py-2.5 text-xs font-semibold text-[#7F231E]"
                >
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => setStep(1)}
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={handleNextToReview}
                >
                  Next: Review Details
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <p className="text-sm font-medium text-forest-950">
                Please check these details before saving:
              </p>

              <dl className="rounded-md border border-warm-border bg-ivory-50 px-4 py-1">
                <InformationRow label="Produce" value={produceName} />
                <InformationRow
                  label="Collector / Member"
                  value={collectorName.trim()}
                />
                <InformationRow label="Weight" value={`${weightKg} kg`} />
                <InformationRow
                  label="Collection Centre"
                  value={collectionCentre.trim() || "Village Collection Centre"}
                />
              </dl>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => setStep(2)}
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Edit Details
                </Button>
                <Button type="submit" variant="primary" size="md">
                  Save Collection Record
                </Button>
              </div>
            </div>
          )}
        </form>
      )}
    </section>
  );
}
