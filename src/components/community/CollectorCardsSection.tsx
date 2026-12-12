"use client";

import { useState } from "react";
import { Calendar, Leaf, MapPin, Scale, UserCheck } from "lucide-react";
import {
  DEMO_COLLECTOR_RECORDS,
  type VerificationStatus,
} from "@/data/community";

const STATUS_FILTERS: Array<"All" | VerificationStatus> = [
  "All",
  "Approved",
  "Quality Checked",
  "Pending Verification",
];

function getStatusPillStyle(status: VerificationStatus) {
  switch (status) {
    case "Approved":
      return "bg-leaf-100 text-forest-900 ring-1 ring-sage-border";
    case "Quality Checked":
      return "bg-forest-900 text-cream-50";
    case "Pending Verification":
      return "bg-cream-100 text-earth-900 ring-1 ring-warm-border";
  }
}

export function CollectorCardsSection() {
  const [filter, setFilter] = useState<"All" | VerificationStatus>("All");

  const filteredRecords =
    filter === "All"
      ? DEMO_COLLECTOR_RECORDS
      : DEMO_COLLECTOR_RECORDS.filter(
          (record) => record.verificationStatus === filter,
        );

  return (
    <section
      aria-labelledby="collector-info-heading"
      className="rounded-2xl border border-sage-border/70 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-4 border-b border-warm-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="collector-info-heading"
              className="font-display text-xl font-semibold text-forest-950"
            >
              Collector Information
            </h2>
            <span className="rounded-full bg-cream-50 px-2.5 py-0.5 text-[11px] font-semibold text-leaf-700 ring-1 ring-warm-border">
              Fictional Demo Records
            </span>
          </div>
          <p className="mt-1 text-sm text-earth-600">
            Recent sample produce intake submissions logged at community
            collection centers.
          </p>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((statusOption) => {
            const active = filter === statusOption;
            return (
              <button
                key={statusOption}
                type="button"
                onClick={() => setFilter(statusOption)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-forest-900 text-cream-50"
                    : "border border-warm-border bg-cream-50 text-earth-700 hover:bg-leaf-100"
                }`}
              >
                {statusOption}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {filteredRecords.map((record) => (
          <article
            key={record.id}
            className="rounded-2xl border border-warm-border bg-cream-50/55 p-4 transition-all hover:border-leaf-500/40 hover:bg-white hover:shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-900 text-cream-50">
                  <UserCheck className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-base font-semibold text-forest-950">
                    {record.collectorName}
                  </h3>
                  <p className="font-mono text-[11px] text-earth-600">
                    {record.lotCode}
                  </p>
                </div>
              </div>

              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${getStatusPillStyle(
                  record.verificationStatus,
                )}`}
              >
                {record.verificationStatus}
              </span>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-warm-border/80 pt-3.5 text-xs">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf-600" />
                <div>
                  <dt className="text-earth-600">Collection Centre</dt>
                  <dd className="mt-0.5 font-semibold text-forest-950">
                    {record.collectionCentre}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Leaf className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf-600" />
                <div>
                  <dt className="text-earth-600">Produce Name</dt>
                  <dd className="mt-0.5 font-semibold text-forest-950">
                    {record.produceName}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Scale className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf-600" />
                <div>
                  <dt className="text-earth-600">Quantity Collected</dt>
                  <dd className="mt-0.5 font-semibold text-forest-950">
                    {record.quantityCollected}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf-600" />
                <div>
                  <dt className="text-earth-600">Collection Date</dt>
                  <dd className="mt-0.5 font-semibold text-forest-950">
                    {record.collectionDate}
                  </dd>
                </div>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </section>
  );
}
