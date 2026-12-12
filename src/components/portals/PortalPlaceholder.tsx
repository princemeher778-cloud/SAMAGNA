import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { PortalIcon } from "@/components/ui/PortalIcon";
import { SAMAGNA_PORTALS, type PortalInfo } from "@/data/samagna";

interface PortalPlaceholderProps {
  portal: PortalInfo;
}

export function PortalPlaceholder({ portal }: PortalPlaceholderProps) {
  return (
    <div className="flex min-h-screen flex-col bg-cream-50">
      <Navbar />
      <main className="flex-1 px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-4xl">
          <Link
            href="/#portals"
            className="inline-flex items-center gap-2 text-sm font-semibold text-leaf-700 transition-colors hover:text-forest-950"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to SAMAGNA Homepage
          </Link>

          <div className="mt-6 rounded-3xl border border-warm-border bg-white p-8 shadow-sm sm:p-12">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-leaf-100 text-forest-900 ring-1 ring-sage-border">
                <PortalIcon icon={portal.icon} className="h-7 w-7" />
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-sage-border bg-cream-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-forest-800">
                <Compass className="h-3.5 w-3.5 text-leaf-600" />
                Portal Route Ready &bull; Module Pending
              </span>
            </div>

            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-leaf-700">
              Intended For: {portal.audience}
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl">
              {portal.name}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-earth-700">
              {portal.shortDescription}
            </p>

            <div className="mt-8 rounded-2xl border border-warm-border bg-cream-50 p-6">
              <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-forest-900">
                Planned Portal Capabilities
              </h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-3">
                {portal.highlights.map((item) => (
                  <li
                    key={item}
                    className="rounded-xl border border-warm-border bg-white p-3.5 text-sm font-medium text-earth-900"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 border-t border-warm-border pt-6">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-earth-600">
                Other SAMAGNA Portals
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {SAMAGNA_PORTALS.filter((item) => item.id !== portal.id).map(
                  (other) => (
                    <Link
                      key={other.id}
                      href={other.href}
                      className="rounded-xl border border-warm-border bg-cream-50 px-3.5 py-2 text-xs font-semibold text-forest-900 transition-colors hover:border-leaf-500/50 hover:bg-leaf-100"
                    >
                      {other.name}
                    </Link>
                  ),
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
