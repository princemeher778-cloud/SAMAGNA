import { SamagnaIllustration } from "@/components/illustrations/SamagnaIllustrations";
import { PageContainer } from "@/components/layout/PageContainer";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { HOW_IT_WORKS_STEPS } from "@/data/samagna";

export function SupplyChainSection() {
  return (
    <section
      id="how-it-works"
      className="border-b border-warm-border bg-ivory-50"
    >
      <PageContainer spacing="editorial">
        <SectionHeading
          eyebrow="How It Works"
          title="Four Simple Steps from Forest to Buyer"
          description="Every batch of forest produce follows four clear steps so collectors, centres, and buyers always know what is happening."
        />

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS_STEPS.map((item) => (
            <article
              key={item.step}
              className="flex flex-col rounded-lg border border-warm-border bg-white p-6"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold tracking-wider text-canopy-800">
                  STEP {item.step}
                </span>
              </div>

              <div className="mt-4">
                <SamagnaIllustration
                  name={item.illustration}
                  className="h-16 w-16"
                />
              </div>

              <h3 className="mt-4 font-display text-2xl font-normal text-forest-950">
                {item.title}
              </h3>
              <p className="mt-1 font-ui-heading text-sm font-semibold text-canopy-800">
                {item.description}
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-earth-700">
                {item.detail}
              </p>
            </article>
          ))}
        </div>
      </PageContainer>
    </section>
  );
}
