import { Compass, Globe2, Handshake, Shield } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { MISSION_PILLARS } from "@/data/samagna";

const PILLAR_ICONS = [Handshake, Compass, Shield, Globe2];

export function MissionSection() {
  return (
    <section
      id="mission"
      className="scroll-mt-20 border-b border-warm-border bg-white py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          {/* Left Mission Narrative */}
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="Our Mission"
              title="Fair Value for Gatherers. Living Integrity for Forests."
              description="Forest communities sustain biodiversity while harvesting high-value natural produce, yet fragmented value chains often obscure origin and erode primary collector returns."
            />

            <div className="mt-8 rounded-3xl border border-forest-800/15 bg-forest-900 p-6 text-cream-50 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-leaf-200">
                Why SAMAGNA Exists
              </p>
              <p className="mt-3 text-sm leading-relaxed text-cream-100/90 sm:text-base">
                SAMAGNA creates shared digital trust across every participant in
                the forest produce lifecycle—giving local collectives clear
                records, equipping operations teams with structured grading
                tools, empowering auditors with AI-supported oversight, and
                inviting buyers to purchase with confidence.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <span className="rounded-full bg-forest-950/70 px-3 py-1 text-xs font-medium text-leaf-200 ring-1 ring-leaf-200/20">
                  Non-Timber Forest Produce
                </span>
                <span className="rounded-full bg-forest-950/70 px-3 py-1 text-xs font-medium text-leaf-200 ring-1 ring-leaf-200/20">
                  Community Equity
                </span>
                <span className="rounded-full bg-forest-950/70 px-3 py-1 text-xs font-medium text-leaf-200 ring-1 ring-leaf-200/20">
                  Verifiable Origin
                </span>
              </div>
            </div>
          </div>

          {/* Right 4 Pillars Grid */}
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
            {MISSION_PILLARS.map((pillar, index) => {
              const Icon = PILLAR_ICONS[index] ?? Compass;
              return (
                <article
                  key={pillar.title}
                  className="flex flex-col justify-between rounded-2xl border border-warm-border bg-cream-50/75 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-leaf-500/40 hover:bg-white hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-leaf-100 text-forest-800 ring-1 ring-sage-border">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-leaf-700 ring-1 ring-warm-border">
                        {pillar.badge}
                      </span>
                    </div>
                    <h3 className="mt-5 font-display text-xl font-semibold text-forest-950">
                      {pillar.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-earth-700">
                      {pillar.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
