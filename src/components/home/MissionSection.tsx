import { PageContainer } from "@/components/layout/PageContainer";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FOREST_PRODUCE_EXAMPLES, MISSION_PILLARS } from "@/data/samagna";

export function MissionSection() {
  return (
    <section
      id="about"
      className="border-b border-warm-border bg-white"
    >
      <PageContainer spacing="editorial">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="About SAMAGNA"
              title="Connecting Forest Communities to Better Markets."
              description="Forest gatherers and Self-Help Groups do the hard work of collecting and drying produce. SAMAGNA gives them clear records so they get fair prices and direct buyers."
            />

            <div className="mt-8 border-t border-warm-border pt-6">
              <p className="font-ui-heading text-xs font-bold uppercase tracking-[0.12em] text-earth-600">
                Common Forest Produce Tracked
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {FOREST_PRODUCE_EXAMPLES.map((item) => (
                  <li
                    key={item}
                    className="rounded-md border border-warm-border bg-ivory-50 px-3 py-1.5 text-xs font-semibold text-forest-950"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="grid gap-px overflow-hidden rounded-lg border border-warm-border bg-warm-border sm:grid-cols-2">
              {MISSION_PILLARS.map((pillar) => (
                <article key={pillar.title} className="bg-ivory-50 p-6 sm:p-7">
                  <span className="inline-block rounded border border-sage-border bg-sage-100 px-2.5 py-0.5 font-ui-heading text-[11px] font-bold uppercase tracking-[0.1em] text-forest-950">
                    {pillar.badge}
                  </span>
                  <h3 className="mt-4 font-ui-heading text-lg font-bold text-forest-950">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-earth-700">
                    {pillar.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
