import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Leaf,
  ShieldCheck,
  Sprout,
} from "lucide-react";

const ECOSYSTEM_LAYERS = [
  {
    code: "STAGE 01",
    title: "Community Collection",
    detail: "Village SHGs & forest gatherers log origin lots",
  },
  {
    code: "STAGE 02",
    title: "Operations & Grading",
    detail: "Standardized sorting, drying & hygienic packaging",
  },
  {
    code: "STAGE 03",
    title: "AI Audit & Governance",
    detail: "Automated anomaly screening & compliance clearance",
  },
  {
    code: "STAGE 04",
    title: "Public Ledger & Market",
    detail: "Open provenance records & direct buyer storefront",
  },
];

export function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-warm-border bg-cream-50">
      {/* Subtle Forest Ambient Gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-full bg-[radial-gradient(circle_at_top_right,rgba(64,145,108,0.12),transparent_52%),radial-gradient(circle_at_bottom_left,rgba(18,51,34,0.08),transparent_48%)]"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Narrative */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-sage-border bg-white px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-forest-800 shadow-xs">
              <Leaf className="h-3.5 w-3.5 text-leaf-600" />
              Community-First Forest Produce Platform
            </div>

            <h1 className="mt-6 font-display text-4xl font-semibold tracking-tight text-forest-950 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
              Stewarding Forest Harvests from{" "}
              <span className="text-leaf-600">Canopy</span> to Conscious Market.
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-earth-700 sm:text-lg">
              SAMAGNA is an integrated digital infrastructure for non-timber
              forest produce. It unites forest-dwelling collector collectives,
              regional processing operations, AI-assisted quality governance,
              public provenance transparency, and direct ethical commerce in one
              accountable ecosystem.
            </p>

            {/* Primary Actions */}
            <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
              <Link
                href="/#portals"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-900 px-6 py-3.5 text-sm font-semibold text-cream-50 shadow-sm transition-all hover:bg-leaf-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf-500"
              >
                Explore the Five Portals
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/#supply-chain"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-sage-border bg-white px-6 py-3.5 text-sm font-semibold text-forest-900 transition-colors hover:bg-leaf-100/70"
              >
                View Supply-Chain Flow
              </Link>
            </div>

            {/* Qualitative Architecture Highlights */}
            <div className="mt-10 grid gap-3 border-t border-warm-border pt-7 sm:grid-cols-3">
              <div className="flex items-start gap-2.5">
                <Sprout className="mt-0.5 h-4 w-4 shrink-0 text-leaf-600" />
                <div>
                  <p className="text-sm font-semibold text-forest-950">
                    Collector-Centric
                  </p>
                  <p className="text-xs text-earth-600">
                    Built around SHGs &amp; village collection centers
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-leaf-600" />
                <div>
                  <p className="text-sm font-semibold text-forest-950">
                    AI-Verified Audits
                  </p>
                  <p className="text-xs text-earth-600">
                    Structured quality &amp; compliance checkpoints
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-leaf-600" />
                <div>
                  <p className="text-sm font-semibold text-forest-950">
                    Public Provenance
                  </p>
                  <p className="text-xs text-earth-600">
                    Open traceability from forest zone to buyer
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Architectural Blueprint Card */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl border border-forest-800/20 bg-forest-950 p-6 text-cream-50 shadow-xl sm:p-8">
              {/* Botanical Decorative Ring */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-leaf-600/20 blur-2xl"
              />

              <div className="relative flex items-center justify-between border-b border-forest-800 pb-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-leaf-200">
                    SAMAGNA Architecture
                  </p>
                  <h2 className="mt-1 font-display text-xl font-semibold text-white">
                    Forest-to-Market Blueprint
                  </h2>
                </div>
                <span className="rounded-lg bg-leaf-600/25 px-2.5 py-1 font-mono text-[11px] font-medium text-leaf-200 ring-1 ring-leaf-200/20">
                  5 Portals
                </span>
              </div>

              <div className="relative mt-5 space-y-3">
                {ECOSYSTEM_LAYERS.map((layer) => (
                  <div
                    key={layer.code}
                    className="rounded-2xl border border-forest-800 bg-forest-900/75 p-4 transition-colors hover:border-leaf-500/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold tracking-wider text-leaf-200">
                        {layer.code}
                      </span>
                      <span className="h-2 w-2 rounded-full bg-leaf-500" />
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-white">
                      {layer.title}
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-cream-100/75">
                      {layer.detail}
                    </p>
                  </div>
                ))}
              </div>

              <div className="relative mt-5 flex items-center justify-between rounded-2xl bg-cream-50 px-4 py-3 text-forest-950">
                <div>
                  <p className="text-xs font-semibold">
                    Unified Traceability Model
                  </p>
                  <p className="text-[11px] text-earth-600">
                    Frontend foundation ready for modular portal rollout
                  </p>
                </div>
                <Link
                  href="/#mission"
                  className="shrink-0 rounded-lg bg-forest-900 px-3 py-1.5 text-xs font-semibold text-cream-50 transition-colors hover:bg-leaf-600"
                >
                  Our Mission
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
