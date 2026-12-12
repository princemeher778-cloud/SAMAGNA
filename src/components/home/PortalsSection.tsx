import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PortalIcon } from "@/components/ui/PortalIcon";
import { SAMAGNA_PORTALS, type PortalInfo } from "@/data/samagna";

function getCardStyles(accentTone: PortalInfo["accentTone"]) {
  if (accentTone === "deep") {
    return {
      card: "border-forest-800 bg-forest-900 text-cream-50 hover:border-leaf-500",
      iconWrap: "bg-leaf-600/25 text-leaf-200 ring-1 ring-leaf-200/20",
      audience: "text-leaf-200",
      title: "text-white",
      desc: "text-cream-100/80",
      divider: "border-forest-800",
      bulletIcon: "text-leaf-200",
      bulletText: "text-cream-100/90",
      cta: "bg-cream-50 text-forest-950 hover:bg-leaf-200",
    };
  }

  if (accentTone === "cream") {
    return {
      card: "border-sage-border bg-cream-50 text-earth-900 hover:border-leaf-600/50",
      iconWrap: "bg-white text-forest-900 ring-1 ring-sage-border",
      audience: "text-leaf-700",
      title: "text-forest-950",
      desc: "text-earth-700",
      divider: "border-warm-border",
      bulletIcon: "text-leaf-600",
      bulletText: "text-earth-800",
      cta: "bg-forest-900 text-cream-50 hover:bg-leaf-600",
    };
  }

  return {
    card: "border-warm-border bg-white text-earth-900 hover:border-leaf-600/50",
    iconWrap: "bg-leaf-100 text-forest-900 ring-1 ring-sage-border",
    audience: "text-leaf-700",
    title: "text-forest-950",
    desc: "text-earth-700",
    divider: "border-warm-border",
    bulletIcon: "text-leaf-600",
    bulletText: "text-earth-800",
    cta: "bg-forest-900 text-cream-50 hover:bg-leaf-600",
  };
}

export function PortalsSection() {
  return (
    <section
      id="portals"
      className="scroll-mt-20 bg-white py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Five Dedicated Portals"
          title="Purpose-Built Workspaces for Every Stakeholder"
          description="SAMAGNA organizes its ecosystem into five specialized portals—each tailored to the operational, governance, public transparency, or commercial role it serves."
          align="center"
        />

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-6">
          {SAMAGNA_PORTALS.map((portal, index) => {
            const styles = getCardStyles(portal.accentTone);
            const spanClass = index < 3 ? "lg:col-span-2" : "lg:col-span-3";

            return (
              <article
                key={portal.id}
                className={`flex flex-col justify-between rounded-3xl border p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg sm:p-7 ${spanClass} ${styles.card}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <span
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${styles.iconWrap}`}
                    >
                      <PortalIcon icon={portal.icon} className="h-6 w-6" />
                    </span>
                    <span
                      className={`font-mono text-xs font-semibold uppercase tracking-wider ${styles.audience}`}
                    >
                      Portal 0{index + 1}
                    </span>
                  </div>

                  <p
                    className={`mt-5 text-xs font-semibold uppercase tracking-[0.12em] ${styles.audience}`}
                  >
                    {portal.audience}
                  </p>
                  <h3
                    className={`mt-1.5 font-display text-2xl font-semibold leading-snug ${styles.title}`}
                  >
                    {portal.name}
                  </h3>
                  <p className={`mt-3 text-sm leading-relaxed ${styles.desc}`}>
                    {portal.shortDescription}
                  </p>

                  <ul
                    className={`mt-5 space-y-2 border-t pt-5 ${styles.divider}`}
                  >
                    {portal.highlights.map((highlight) => (
                      <li
                        key={highlight}
                        className={`flex items-start gap-2.5 text-sm ${styles.bulletText}`}
                      >
                        <Check
                          className={`mt-0.5 h-4 w-4 shrink-0 ${styles.bulletIcon}`}
                        />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7">
                  <Link
                    href={portal.href}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf-500 ${styles.cta}`}
                  >
                    Open {portal.name}
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
