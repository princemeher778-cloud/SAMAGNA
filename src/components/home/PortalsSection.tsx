import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { ProducePlate } from "@/components/illustrations/ProducePlate";
import { SamagnaIllustration } from "@/components/illustrations/SamagnaIllustrations";
import { PageContainer } from "@/components/layout/PageContainer";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { computeTransparencySummary } from "@/lib/transparency-summary";
import {
  MARKETPLACE_PREVIEW_PRODUCTS,
  SAMAGNA_PORTALS,
} from "@/data/samagna";

export function PortalsSection() {
  const transparencyKpis = computeTransparencySummary();

  return (
    <>
      {/* Portal Directory */}
      <section
        id="portals"
        className="border-b border-warm-border bg-white"
      >
        <PageContainer spacing="editorial">
          <SectionHeading
            eyebrow="Our Portals"
            title="Choose the Workspace Built for Your Work"
            description="Each group in the forest produce network has a dedicated place with simple tools for their daily tasks."
          />

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {SAMAGNA_PORTALS.map((portal) => (
              <article
                key={portal.id}
                className="flex flex-col justify-between rounded-lg border border-warm-border bg-ivory-50 p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <SamagnaIllustration
                      name={portal.illustration}
                      className="h-14 w-14 shrink-0"
                    />
                    <span className="rounded border border-warm-border bg-white px-2.5 py-1 text-[11px] font-semibold text-earth-700">
                      {portal.audience}
                    </span>
                  </div>

                  <h3 className="mt-5 font-ui-heading text-lg font-bold text-forest-950">
                    {portal.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-earth-700">
                    {portal.shortDescription}
                  </p>

                  <ul className="mt-4 space-y-2 border-t border-warm-border pt-4">
                    {portal.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 text-xs font-medium text-forest-950"
                      >
                        <Check
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-canopy-800"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6">
                  <Link
                    href={portal.href}
                    className="inline-flex min-h-[44px] w-full items-center justify-between rounded-md border border-forest-950/20 bg-white px-4 py-2.5 text-sm font-semibold text-forest-950 transition-colors hover:bg-forest-950 hover:text-ivory-50"
                  >
                    <span>{portal.ctaLabel}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Public Transparency Preview */}
      <section className="border-b border-warm-border bg-sand-100">
        <PageContainer spacing="editorial">
          <div className="grid items-start gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SectionHeading
                eyebrow="Public Transparency"
                title="See Where Forest Products Come From."
                description="Anyone can check how much produce was collected, which districts it came from, how much passed quality checks, and how much was paid to collectors. No login is needed."
              />
              <div className="mt-6">
                <Link
                  href="/public-transparency"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-md bg-forest-950 px-5 py-3 text-sm font-semibold text-ivory-50 transition-colors hover:bg-canopy-800"
                >
                  Open Public Transparency
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              <div className="rounded-lg border border-warm-border bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-earth-600">
                  Total Produce Recorded (Demo)
                </p>
                <p className="mt-2 font-display text-3xl text-forest-950 tabular-nums">
                  {transparencyKpis.totalAggregatedKg.toLocaleString()} kg
                </p>
                <p className="mt-1 text-xs text-earth-700">
                  Across {transparencyKpis.participatingShgs} Self-Help
                  Groups
                </p>
              </div>
              <div className="rounded-lg border border-warm-border bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-earth-600">
                  Passed Quality Checks (Demo)
                </p>
                <p className="mt-2 font-display text-3xl text-forest-950 tabular-nums">
                  {transparencyKpis.qualityPassRate}%
                </p>
                <p className="mt-1 text-xs text-earth-700">
                  {transparencyKpis.acceptedQuantityKg.toLocaleString()}{" "}
                  kg approved for market
                </p>
              </div>
              <div className="rounded-lg border border-warm-border bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-earth-600">
                  Registered Collectors (Demo)
                </p>
                <p className="mt-2 font-display text-3xl text-forest-950 tabular-nums">
                  {transparencyKpis.registeredCollectors.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-earth-700">
                  In 5 Odisha forest districts
                </p>
              </div>
              <div className="rounded-lg border border-warm-border bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-earth-600">
                  Payments Settled (Demo)
                </p>
                <p className="mt-2 font-display text-3xl text-forest-950 tabular-nums">
                  ₹{transparencyKpis.verifiedSettledInr.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-earth-700">
                  {transparencyKpis.settlementRate}% of total payable
                  settled
                </p>
              </div>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* Marketplace Preview */}
      <section className="border-b border-warm-border bg-ivory-50">
        <PageContainer spacing="editorial">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="Marketplace Preview"
              title="Verified Forest Produce"
              description="Explore sample produce lots listed by community collectives with clear origin, weight, grade, and price."
            />
            <ButtonLink
              href="/marketplace"
              variant="secondary"
              size="md"
              className="shrink-0"
            >
              View All Products
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </ButtonLink>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {MARKETPLACE_PREVIEW_PRODUCTS.map((product) => (
              <article
                key={product.id}
                className="flex flex-col overflow-hidden rounded-lg border border-warm-border bg-white"
              >
                <div className="relative aspect-[16/10] w-full border-b border-warm-border bg-ivory-50">
                  <ProducePlate
                    produceId={product.visualKey}
                    title={product.name}
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-ui-heading text-base font-bold text-forest-950">
                        {product.name}
                      </h3>
                    </div>
                    <p className="mt-0.5 text-xs text-earth-600">
                      {product.localName} &bull; {product.originDistrict}
                    </p>
                    <div className="mt-3">
                      <StatusIndicator
                        tone="success"
                        label={product.availabilityStatus}
                      />
                    </div>
                  </div>

                  <dl className="mt-4 space-y-1.5 border-t border-warm-border pt-3 text-xs">
                    <div className="flex justify-between">
                      <dt className="text-earth-600">Grade</dt>
                      <dd className="font-semibold text-forest-950">
                        {product.grade}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-earth-600">Available</dt>
                      <dd className="font-semibold text-forest-950 tabular-nums">
                        {product.availableQuantity}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-earth-600">Price</dt>
                      <dd className="font-semibold text-canopy-800 tabular-nums">
                        {product.priceLabel}
                      </dd>
                    </div>
                  </dl>
                </div>
              </article>
            ))}
          </div>
        </PageContainer>
      </section>
      <section className="bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-normal text-forest-950 sm:text-4xl">
            Ready to Explore SAMAGNA?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base text-earth-700">
            Open the Community Portal to try recording a collection, or sign in
            with a demo account to see each role workspace.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href="/community" variant="primary" size="lg">
              Open Community Portal
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="/login" variant="secondary" size="lg">
              Sign In or Try Demo Accounts
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
