import Link from "next/link";
import { SamagnaLogo } from "@/components/brand/SamagnaLogo";
import { PRIMARY_NAV_ITEMS, SAMAGNA_PORTALS } from "@/data/samagna";

export function Footer() {
  return (
    <footer className="border-t border-forest-800 bg-forest-950 text-cream-50">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-5">
            <SamagnaLogo variant="light" showSubtitle />
            <p className="mt-5 max-w-md text-sm leading-relaxed text-cream-100/75">
              SAMAGNA is an integrated forest produce ecosystem connecting
              forest-dwelling communities, regional processing centers,
              AI-assisted quality governance, public provenance transparency,
              and ethical direct commerce.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-leaf-500/30 bg-forest-900/80 px-3.5 py-1.5 text-xs font-medium text-leaf-200">
              <span
                className="h-2 w-2 rounded-full bg-leaf-500"
                aria-hidden="true"
              />
              Frontend Foundation &bull; Modular Portal Architecture
            </div>
          </div>

          {/* Explore Links */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-leaf-200">
              Platform Overview
            </h3>
            <ul className="mt-4 space-y-2.5">
              {PRIMARY_NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm text-cream-100/80 transition-colors hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Portal Links */}
          <div className="lg:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-leaf-200">
              SAMAGNA Portals
            </h3>
            <ul className="mt-4 space-y-2.5">
              {SAMAGNA_PORTALS.map((portal) => (
                <li key={portal.id}>
                  <Link
                    href={portal.href}
                    className="text-sm text-cream-100/80 transition-colors hover:text-white"
                  >
                    {portal.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-forest-800/90 pt-8 text-xs text-cream-100/60 sm:flex-row sm:items-center">
          <p>
            &copy; 2026 SAMAGNA Forest Produce Network. Built for community
            stewardship &amp; supply-chain transparency.
          </p>
          <p>Deep Green &bull; Leaf Green &bull; Warm Cream Design System</p>
        </div>
      </div>
    </footer>
  );
}
