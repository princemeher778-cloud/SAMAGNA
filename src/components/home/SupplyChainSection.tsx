import { ArrowRight, FileCheck2, Sprout } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FOREST_PRODUCE_EXAMPLES, SUPPLY_CHAIN_STAGES } from "@/data/samagna";

export function SupplyChainSection() {
  return (
    <section
      id="supply-chain"
      className="scroll-mt-20 border-b border-warm-border bg-cream-50 py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <SectionHeading
            eyebrow="Supply-Chain Overview"
            title="Five Connected Stages from Forest Floor to Ethical Buyer"
            description="Every batch harvested through SAMAGNA progresses through clearly defined operational and governance checkpoints so provenance remains intact at every handoff."
          />

          {/* Representative Forest Produce Context */}
          <div className="max-w-md rounded-2xl border border-sage-border bg-white p-4 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-forest-800">
              <Sprout className="h-4 w-4 text-leaf-600" />
              Representative Forest Produce
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {FOREST_PRODUCE_EXAMPLES.map((produce) => (
                <span
                  key={produce}
                  className="rounded-lg bg-leaf-100/75 px-2.5 py-1 text-xs font-medium text-forest-900"
                >
                  {produce}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Connected 5-Stage Pipeline */}
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {SUPPLY_CHAIN_STAGES.map((stage, index) => (
            <article
              key={stage.step}
              className="group relative flex flex-col justify-between rounded-2xl border border-warm-border bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-leaf-500/50 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center rounded-lg bg-forest-900 px-2.5 py-1 font-mono text-xs font-semibold text-cream-50">
                    STEP {stage.step}
                  </span>
                  {index < SUPPLY_CHAIN_STAGES.length - 1 && (
                    <ArrowRight
                      className="hidden h-4 w-4 text-leaf-500 lg:block"
                      aria-hidden="true"
                    />
                  )}
                </div>

                <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-leaf-700">
                  {stage.actor}
                </p>
                <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-forest-950">
                  {stage.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-earth-700">
                  {stage.summary}
                </p>
              </div>

              <div className="mt-5 border-t border-warm-border pt-3.5">
                <div className="flex items-start gap-2 text-xs font-medium text-forest-800">
                  <FileCheck2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf-600" />
                  <span>{stage.artifact}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
