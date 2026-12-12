import Link from "next/link";
import { SamagnaLogo } from "@/components/brand/SamagnaLogo";
import { PRIMARY_NAV_ITEMS, SAMAGNA_PORTALS } from "@/data/samagna";

export function Footer() {
  return (
    <footer className="border-t border-canopy-800 bg-forest-950 text-ivory-50">
      <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-5">
            <SamagnaLogo variant="light" showSubtitle />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-ivory-50/80">
              SAMAGNA helps forest communities record their produce, check
              product quality, track batches from village to warehouse, and
              connect directly with buyers.
            </p>
            <p className="mt-4 text-xs font-medium text-sage-200">
              Built for forest collectors, Self-Help Groups, processing centres,
              buyers, and citizens.
            </p>
          </div>

          {/* Website Links */}
          <div className="lg:col-span-3">
            <h3 className="font-ui-heading text-xs font-bold uppercase tracking-[0.12em] text-sage-200">
              Explore
            </h3>
            <ul className="mt-3.5 space-y-2.5">
              {PRIMARY_NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm text-ivory-50/85 transition-colors hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Portal Links */}
          <div className="lg:col-span-4">
            <h3 className="font-ui-heading text-xs font-bold uppercase tracking-[0.12em] text-sage-200">
              Portals
            </h3>
            <ul className="mt-3.5 space-y-2.5">
              {SAMAGNA_PORTALS.map((portal) => (
                <li key={portal.id}>
                  <Link
                    href={portal.href}
                    className="text-sm text-ivory-50/85 transition-colors hover:text-white"
                  >
                    {portal.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-canopy-800 pt-6 text-xs text-ivory-50/70 sm:flex-row sm:items-center">
          <p>&copy; 2026 SAMAGNA Forest Produce Network.</p>
          <p>Community-first forest produce records and open transparency.</p>
        </div>
      </div>
    </footer>
  );
}
