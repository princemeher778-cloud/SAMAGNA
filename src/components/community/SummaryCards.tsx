import { CheckCircle2, Clock3, Scale } from "lucide-react";
import { COMMUNITY_SUMMARY_METRICS } from "@/data/community";

const METRIC_ICONS = {
  "total-collected": Scale,
  "pending-verification": Clock3,
  "approved-collections": CheckCircle2,
};

export function SummaryCards() {
  return (
    <section aria-labelledby="summary-cards-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="summary-cards-heading"
          className="text-sm font-semibold uppercase tracking-[0.12em] text-earth-600"
        >
          Community Collection Summary
        </h2>
        <span className="rounded-full border border-sage-border bg-cream-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-forest-800">
          Illustrative Demo Data
        </span>
      </div>

      <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {COMMUNITY_SUMMARY_METRICS.map((metric) => {
          const Icon =
            METRIC_ICONS[metric.id as keyof typeof METRIC_ICONS] ?? Scale;
          const badgeClasses =
            metric.tone === "deep"
              ? "bg-forest-900 text-cream-50"
              : metric.tone === "cream"
                ? "bg-cream-100 text-forest-900 border border-warm-border"
                : "bg-leaf-100 text-leaf-700 border border-sage-border";

          return (
            <article
              key={metric.id}
              className="rounded-2xl border border-sage-border/70 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-earth-600">
                    {metric.label}
                  </p>
                  <p className="mt-2 font-display text-3xl font-semibold tracking-tight text-forest-950">
                    {metric.value}
                  </p>
                </div>
                <span
                  className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${badgeClasses}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-warm-border/70 pt-3">
                <p className="text-xs text-earth-600">{metric.sublabel}</p>
                <span className="shrink-0 rounded-md bg-cream-50 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-leaf-700 ring-1 ring-warm-border">
                  Demo
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
