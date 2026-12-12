import { CheckCircle2, Clock3, Scale } from "lucide-react";
import { COMMUNITY_SUMMARY_METRICS } from "@/data/community";

const METRIC_ICONS = {
  "total-collected": Scale,
  "pending-verification": Clock3,
  "approved-collections": CheckCircle2,
};

const PLAIN_LABELS: Record<string, { title: string; note: string }> = {
  "total-collected": {
    title: "Total Produce Collected",
    note: "Demo total across 5 produce types",
  },
  "pending-verification": {
    title: "Waiting for Approval",
    note: "4 demo records waiting at village centre",
  },
  "approved-collections": {
    title: "Approved Collections",
    note: "19 demo lots cleared for next step",
  },
};

export function SummaryCards() {
  return (
    <section aria-labelledby="summary-cards-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="summary-cards-heading"
          className="font-ui-heading text-xs font-bold uppercase tracking-[0.12em] text-earth-600"
        >
          What We Have Collected (Demo Summary)
        </h2>
      </div>

      <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {COMMUNITY_SUMMARY_METRICS.map((metric) => {
          const Icon =
            METRIC_ICONS[metric.id as keyof typeof METRIC_ICONS] ?? Scale;
          const plain = PLAIN_LABELS[metric.id];

          return (
            <article
              key={metric.id}
              className="rounded-lg border border-warm-border bg-white p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-earth-700">
                    {plain?.title ?? metric.label}
                  </p>
                  <p className="mt-2 font-display text-3xl text-forest-950 tabular-nums">
                    {metric.value}
                  </p>
                </div>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-warm-border bg-ivory-50 text-forest-950">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>

              <p className="mt-3 border-t border-warm-border pt-3 text-xs text-earth-600">
                {plain?.note ?? metric.sublabel}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
