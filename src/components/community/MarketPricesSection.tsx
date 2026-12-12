import { Info, Sprout, Tag } from "lucide-react";
import { FOREST_PRODUCE_MARKET_PRICES } from "@/data/community";

export function MarketPricesSection() {
  return (
    <section
      aria-labelledby="market-prices-heading"
      className="rounded-2xl border border-sage-border/70 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-3 border-b border-warm-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="market-prices-heading"
              className="font-display text-xl font-semibold text-forest-950"
            >
              Forest Produce Market Prices
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-cream-100 px-2.5 py-0.5 text-[11px] font-semibold text-forest-800 ring-1 ring-warm-border">
              <Info className="h-3 w-3 text-leaf-600" />
              Demo Data Only
            </span>
          </div>
          <p className="mt-1 text-sm text-earth-600">
            Illustrative sample reference rates for Minor Forest Produce. Not
            live market or statutory procurement prices.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {FOREST_PRODUCE_MARKET_PRICES.map((item) => (
          <article
            key={item.id}
            className="flex flex-col justify-between rounded-2xl border border-warm-border bg-cream-50/75 p-4 transition-all hover:-translate-y-0.5 hover:border-leaf-500/40 hover:bg-white hover:shadow-sm"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-leaf-100 text-forest-800 ring-1 ring-sage-border">
                  <Sprout className="h-4 w-4" />
                </span>
                <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-leaf-700 ring-1 ring-warm-border">
                  {item.grade}
                </span>
              </div>

              <h3 className="mt-3.5 font-display text-lg font-semibold text-forest-950">
                {item.name}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-earth-600">
                {item.localNote}
              </p>
            </div>

            <div className="mt-4 border-t border-warm-border pt-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-2xl font-semibold text-forest-900">
                  {item.demoPrice}
                </span>
                <span className="text-xs font-medium text-earth-600">
                  {item.unit}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-leaf-700">
                <Tag className="h-3 w-3" />
                Illustrative Demo Price
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
