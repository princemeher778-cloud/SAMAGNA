import Image from "next/image";
import { Leaf, ShieldCheck } from "lucide-react";
import { SamagnaLogo } from "@/components/brand/SamagnaLogo";

export function LoginBrandPanel() {
  return (
    <aside className="relative flex w-full flex-col justify-between overflow-hidden bg-forest-950 px-6 py-8 text-cream-50 sm:px-10 lg:px-12 lg:py-12">
      {/* Subtle Leaf-Green Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(64,145,108,0.22),transparent_55%),radial-gradient(circle_at_bottom_left,rgba(45,106,79,0.25),transparent_55%)]"
      />

      {/* Brand Header */}
      <div className="relative z-10 flex items-center justify-between gap-4">
        <SamagnaLogo variant="light" showSubtitle />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-leaf-200/20 bg-forest-900/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-leaf-200 lg:hidden">
          <Leaf className="h-3 w-3" />
          Portal Sign In
        </span>
      </div>

      {/* Main Showcase Content */}
      <div className="relative z-10 mt-6 lg:my-auto lg:py-8">
        <div className="hidden overflow-hidden rounded-3xl border border-white/10 bg-forest-900/60 shadow-2xl lg:block">
          <div className="relative aspect-[16/10] w-full">
            <Image
              src="/images/forest-produce.jpg"
              alt="Natural non-timber forest produce including wild honey, tamarind pods, and dried mahua blossoms"
              fill
              priority
              sizes="(min-width: 1024px) 44vw, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-forest-950/85 via-forest-950/15 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-950/80 px-3 py-1 text-[11px] font-medium text-leaf-200 backdrop-blur-sm ring-1 ring-white/15">
                <Leaf className="h-3 w-3 text-leaf-500" />
                Wild Honey &bull; Tamarind &bull; Mahua
              </span>
            </div>
          </div>
        </div>

        <div className="lg:mt-7">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Stewarding Forest Harvests with Verified Trust.
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-cream-100/80 sm:text-base">
            SAMAGNA connects forest collector collectives, processing centers,
            AI-assisted quality governance, and ethical markets through one
            transparent supply-chain network.
          </p>
        </div>
      </div>

      {/* Role-Based Routing Note */}
      <div className="relative z-10 mt-6 hidden rounded-2xl border border-forest-800 bg-forest-900/75 p-4 lg:block">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-leaf-600/25 text-leaf-200 ring-1 ring-leaf-200/20">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-leaf-200">
              Server-Verified Role Access
            </p>
            <p className="mt-1 text-xs leading-relaxed text-cream-100/75">
              Portal access is never chosen on the sign-in screen. Once
              authenticated, SAMAGNA verifies your authorized role from the
              database and routes you to the right workspace.
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
