import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { ButtonLink } from "@/components/ui/Button";
import { SAMAGNA_MEDIA } from "@/lib/media/assets";

export function HeroSection() {
  return (
    <section className="border-b border-warm-border bg-ivory-50">
      <PageContainer spacing="editorial">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Editorial Left Column */}
          <div className="lg:col-span-6">
            <p className="font-ui-heading text-xs font-bold uppercase tracking-[0.14em] text-canopy-800">
              Forest Produce Network &bull; Odisha
            </p>

            <h1 className="mt-3 font-display text-4xl font-normal leading-[1.08] tracking-tight text-forest-950 sm:text-5xl lg:text-[3.35rem]">
              From Forest Communities to Wider Markets.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-earth-700 sm:text-lg">
              SAMAGNA helps forest communities record their produce, check
              quality, track products and connect with buyers.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <ButtonLink href="/community" variant="primary" size="lg">
                Explore SAMAGNA
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href="/#how-it-works" variant="secondary" size="lg">
                See How It Works
              </ButtonLink>
            </div>

            {/* Editorial Key Facts Strip */}
            <dl className="mt-10 grid grid-cols-1 gap-6 border-t border-warm-border pt-6 sm:grid-cols-3">
              <div>
                <dt className="font-ui-heading text-xs font-bold uppercase tracking-[0.1em] text-earth-600">
                  For Collectors
                </dt>
                <dd className="mt-1 text-sm font-medium text-forest-950">
                  Simple collection and payment records
                </dd>
              </div>
              <div>
                <dt className="font-ui-heading text-xs font-bold uppercase tracking-[0.1em] text-earth-600">
                  Quality Checks
                </dt>
                <dd className="mt-1 text-sm font-medium text-forest-950">
                  Clear weight, drying, and grade logs
                </dd>
              </div>
              <div>
                <dt className="font-ui-heading text-xs font-bold uppercase tracking-[0.1em] text-earth-600">
                  Open Data
                </dt>
                <dd className="mt-1 text-sm font-medium text-forest-950">
                  Anyone can check where produce comes from
                </dd>
              </div>
            </dl>
          </div>

          {/* Authentic Photography Right Column */}
          <div className="lg:col-span-6">
            <figure className="overflow-hidden rounded-lg border border-warm-border bg-sand-100">
              <div className="relative aspect-[4/3] w-full">
                <Image
                  src={SAMAGNA_MEDIA.heroEditorialPhoto.src}
                  alt={SAMAGNA_MEDIA.heroEditorialPhoto.alt}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-center"
                />
              </div>
              <figcaption className="flex items-center justify-between border-t border-warm-border bg-white px-4 py-3 text-xs text-earth-700">
                <span>{SAMAGNA_MEDIA.heroEditorialPhoto.caption}</span>
                <span className="font-mono font-semibold text-forest-950">
                  Odisha NTFP
                </span>
              </figcaption>
            </figure>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
