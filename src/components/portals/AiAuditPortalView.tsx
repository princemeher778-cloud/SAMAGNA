import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SamagnaIllustration } from "@/components/illustrations/SamagnaIllustrations";
import { PageContainer } from "@/components/layout/PageContainer";
import { getButtonClasses } from "@/components/ui/Button";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { computeTransparencySummary } from "@/lib/transparency-summary";

export function AiAuditPortalView() {
  const summary = computeTransparencySummary();

  return (
    <PageContainer spacing="default">
      <div className="flex flex-col justify-between gap-4 border-b border-warm-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-ui-heading text-xs font-bold uppercase tracking-[0.14em] text-canopy-800">
            Quality Review &amp; Administration
          </p>
          <h1 className="mt-2 font-display text-3xl font-normal text-forest-950 sm:text-4xl">
            AI-Powered Quality Checks &amp; Approvals
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-earth-700 sm:text-base">
            Review batch quality results, spot weight or moisture issues early,
            and approve community accounts and reported problems.
          </p>
        </div>

        <Link
          href="/login"
          className={getButtonClasses("primary", "md", "shrink-0")}
        >
          Sign In as Reviewer or Admin
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Review Overview Cards */}
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-warm-border bg-white p-5">
          <SamagnaIllustration name="quality" className="h-14 w-14" />
          <h2 className="mt-4 font-ui-heading text-base font-bold text-forest-950">
            Automated Quality Screening
          </h2>
          <p className="mt-1 text-sm text-earth-700">
            Checks weight, moisture, and grading logs for unusual numbers before
            batches go to market.
          </p>
        </div>
        <div className="rounded-lg border border-warm-border bg-white p-5">
          <SamagnaIllustration name="verification" className="h-14 w-14" />
          <h2 className="mt-4 font-ui-heading text-base font-bold text-forest-950">
            Account &amp; Role Approvals
          </h2>
          <p className="mt-1 text-sm text-earth-700">
            Review new collector, SHG, and staff requests so only verified
            members access sensitive records.
          </p>
        </div>
        <div className="rounded-lg border border-warm-border bg-white p-5">
          <SamagnaIllustration name="payments" className="h-14 w-14" />
          <h2 className="mt-4 font-ui-heading text-base font-bold text-forest-950">
            Payment &amp; Problem Checks
          </h2>
          <p className="mt-1 text-sm text-earth-700">
            Confirm collector payouts match approved weights and resolve any
            reported problems quickly.
          </p>
        </div>
      </div>

      {/* Audit Compliance Snapshot */}
      <section className="mt-8 rounded-lg border border-warm-border bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-warm-border pb-4">
          <h2 className="font-ui-heading text-lg font-bold text-forest-950">
            Current Quality &amp; Compliance Summary (Demo)
          </h2>
          <StatusIndicator tone="success" label="All Checks Active" />
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-md border border-warm-border bg-ivory-50 p-4">
            <p className="text-xs font-semibold text-earth-600">
              Quality Pass Rate
            </p>
            <p className="mt-1 font-display text-2xl text-forest-950 tabular-nums">
              {summary.qualityPassRate}%
            </p>
          </div>
          <div className="rounded-md border border-warm-border bg-ivory-50 p-4">
            <p className="text-xs font-semibold text-earth-600">
              Inspections Completed
            </p>
            <p className="mt-1 font-display text-2xl text-forest-950 tabular-nums">
              {summary.completedInspections}
            </p>
          </div>
          <div className="rounded-md border border-warm-border bg-ivory-50 p-4">
            <p className="text-xs font-semibold text-earth-600">
              Approved Produce
            </p>
            <p className="mt-1 font-display text-2xl text-forest-950 tabular-nums">
              {summary.acceptedQuantityKg.toLocaleString()} kg
            </p>
          </div>
          <div className="rounded-md border border-warm-border bg-ivory-50 p-4">
            <p className="text-xs font-semibold text-earth-600">
              Settlement Rate
            </p>
            <p className="mt-1 font-display text-2xl text-forest-950 tabular-nums">
              {summary.settlementRate}%
            </p>
          </div>
        </div>
      </section>
    </PageContainer>
  );
}
