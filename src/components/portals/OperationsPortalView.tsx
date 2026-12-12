import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SamagnaIllustration } from "@/components/illustrations/SamagnaIllustrations";
import { PageContainer } from "@/components/layout/PageContainer";
import { getButtonClasses } from "@/components/ui/Button";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { DEMO_COLLECTOR_RECORDS, DEMO_TRACKING_BATCHES } from "@/data/community";

export function OperationsPortalView() {
  return (
    <PageContainer spacing="default">
      <div className="flex flex-col justify-between gap-4 border-b border-warm-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-ui-heading text-xs font-bold uppercase tracking-[0.14em] text-canopy-800">
            Operations Portal &bull; Sorting, Grading &amp; Dispatch
          </p>
          <h1 className="mt-2 font-display text-3xl font-normal text-forest-950 sm:text-4xl">
            Sorting and Quality Checks
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-earth-700 sm:text-base">
            Track incoming produce from village centres, check moisture and
            grade, and prepare approved batches for storage and transport.
          </p>
        </div>

        <Link
          href="/login"
          className={getButtonClasses("primary", "md", "shrink-0")}
        >
          Sign In to Operations Role
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* 3 Picture-Supported Operational Stages */}
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-warm-border bg-white p-5">
          <SamagnaIllustration name="weighing" className="h-14 w-14" />
          <h2 className="mt-4 font-ui-heading text-base font-bold text-forest-950">
            1. Receive &amp; Weigh
          </h2>
          <p className="mt-1 text-sm text-earth-700">
            Check incoming village bags on the centre scale and confirm lot
            weight.
          </p>
        </div>
        <div className="rounded-lg border border-warm-border bg-white p-5">
          <SamagnaIllustration name="sorting" className="h-14 w-14" />
          <h2 className="mt-4 font-ui-heading text-base font-bold text-forest-950">
            2. Sort &amp; Grade
          </h2>
          <p className="mt-1 text-sm text-earth-700">
            Clean, dry, and separate produce into Grade A and Grade B lots.
          </p>
        </div>
        <div className="rounded-lg border border-warm-border bg-white p-5">
          <SamagnaIllustration name="transport" className="h-14 w-14" />
          <h2 className="mt-4 font-ui-heading text-base font-bold text-forest-950">
            3. Store &amp; Transport
          </h2>
          <p className="mt-1 text-sm text-earth-700">
            Seal approved sacks, log warehouse bins, and schedule dispatch.
          </p>
        </div>
      </div>

      {/* Active Batches Table */}
      <section className="mt-8 rounded-lg border border-warm-border bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-warm-border pb-4">
          <h2 className="font-ui-heading text-lg font-bold text-forest-950">
            Active Processing &amp; Transport Batches (Demo)
          </h2>
          <StatusIndicator tone="info" label="Demo Operations Data" />
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-warm-border text-xs font-bold uppercase tracking-wider text-earth-600">
                <th className="py-3 pr-4">Batch ID</th>
                <th className="py-3 pr-4">Produce</th>
                <th className="py-3 pr-4">SHG / Centre</th>
                <th className="py-3 pr-4">Weight</th>
                <th className="py-3">Current Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-warm-border">
              {DEMO_TRACKING_BATCHES.map((batch) => (
                <tr key={batch.batchId}>
                  <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-forest-950">
                    {batch.batchId}
                  </td>
                  <td className="py-3.5 pr-4 font-semibold text-forest-950">
                    {batch.produce}
                  </td>
                  <td className="py-3.5 pr-4 text-earth-700">{batch.shgName}</td>
                  <td className="py-3.5 pr-4 font-semibold tabular-nums text-forest-950">
                    {batch.quantity}
                  </td>
                  <td className="py-3.5">
                    <StatusIndicator
                      tone={batch.currentStageIndex >= 4 ? "success" : "info"}
                      label={batch.updatedLabel.replace("Demo stage: ", "")}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Village Intake Queue */}
      <section className="mt-6 rounded-lg border border-warm-border bg-white p-5 sm:p-6">
        <h2 className="font-ui-heading text-lg font-bold text-forest-950">
          Incoming Village Records (Demo)
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {DEMO_COLLECTOR_RECORDS.slice(0, 6).map((rec) => (
            <div
              key={rec.id}
              className="rounded-md border border-warm-border bg-ivory-50 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-ui-heading text-sm font-bold text-forest-950">
                  {rec.produceName}
                </p>
                <StatusIndicator
                  tone={
                    rec.verificationStatus === "Approved"
                      ? "success"
                      : rec.verificationStatus === "Quality Checked"
                        ? "info"
                        : "warning"
                  }
                  label={
                    rec.verificationStatus === "Pending Verification"
                      ? "Waiting for Approval"
                      : rec.verificationStatus
                  }
                />
              </div>
              <p className="mt-1.5 text-xs text-earth-700">
                {rec.collectorName} &bull; {rec.collectionCentre}
              </p>
              <p className="mt-1 font-mono text-xs font-semibold text-forest-950 tabular-nums">
                {rec.quantityCollected} &bull; {rec.lotCode}
              </p>
            </div>
          ))}
        </div>
      </section>
    </PageContainer>
  );
}
