import {
  HelpCircle,
  Mail,
  MapPin,
  PackageCheck,
  Phone,
  ShieldCheck,
  User,
  UsersRound,
} from "lucide-react";
import {
  DEMO_ORDERS_DATA,
  DEMO_PROFILE_DATA,
  DEMO_SHG_DETAILS,
} from "@/data/community";

export function ProfilePanel() {
  return (
    <section className="rounded-2xl border border-sage-border/70 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-warm-border pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-900 text-cream-50">
            <User className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-xl font-semibold text-forest-950">
              {DEMO_PROFILE_DATA.memberName}
            </h2>
            <p className="text-sm text-earth-600">
              {DEMO_PROFILE_DATA.memberRole}
            </p>
          </div>
        </div>
        <span className="rounded-full bg-cream-50 px-3 py-1 text-xs font-semibold text-leaf-700 ring-1 ring-warm-border">
          Illustrative Demo Profile
        </span>
      </div>

      <dl className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-cream-50 p-4">
          <dt className="text-xs font-medium text-earth-600">Cluster Code</dt>
          <dd className="mt-1 font-mono text-sm font-semibold text-forest-950">
            {DEMO_PROFILE_DATA.clusterCode}
          </dd>
        </div>
        <div className="rounded-xl bg-cream-50 p-4">
          <dt className="text-xs font-medium text-earth-600">Village Centre</dt>
          <dd className="mt-1 text-sm font-semibold text-forest-950">
            {DEMO_PROFILE_DATA.villageCentre}
          </dd>
        </div>
        <div className="rounded-xl bg-cream-50 p-4">
          <dt className="text-xs font-medium text-earth-600">Forest Zone</dt>
          <dd className="mt-1 text-sm font-semibold text-forest-950">
            {DEMO_PROFILE_DATA.forestRange}
          </dd>
        </div>
      </dl>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-earth-600">
          Primary Produce:
        </span>
        {DEMO_PROFILE_DATA.activeProduce.map((item) => (
          <span
            key={item}
            className="rounded-lg bg-leaf-100 px-2.5 py-1 text-xs font-medium text-forest-900"
          >
            {item}
          </span>
        ))}
      </div>
    </section>
  );
}

export function OrdersPanel() {
  return (
    <section className="rounded-2xl border border-sage-border/70 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-warm-border pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-leaf-100 text-forest-900 ring-1 ring-sage-border">
            <PackageCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-xl font-semibold text-forest-950">
              My Orders &amp; Allocations
            </h2>
            <p className="text-sm text-earth-600">
              Sample community dispatch allocations (Demo records)
            </p>
          </div>
        </div>
        <span className="rounded-full bg-cream-50 px-3 py-1 text-xs font-semibold text-leaf-700 ring-1 ring-warm-border">
          Demo Data
        </span>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {DEMO_ORDERS_DATA.map((order) => (
          <article
            key={order.orderId}
            className="rounded-xl border border-warm-border bg-cream-50/70 p-4"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-semibold text-forest-900">
                {order.orderId}
              </span>
              <span className="text-xs text-earth-600">{order.date}</span>
            </div>
            <h3 className="mt-2 font-display text-base font-semibold text-forest-950">
              {order.produce} ({order.quantity})
            </h3>
            <p className="mt-1 text-xs text-earth-600">{order.buyerLabel}</p>
            <div className="mt-3 inline-flex rounded-full bg-leaf-100 px-2.5 py-1 text-[11px] font-semibold text-forest-900">
              {order.status}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function ShgDetailsPanel() {
  return (
    <section className="rounded-2xl border border-sage-border/70 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-warm-border pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-900 text-cream-50">
            <UsersRound className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-xl font-semibold text-forest-950">
              {DEMO_SHG_DETAILS.shgName}
            </h2>
            <p className="text-sm text-earth-600">
              {DEMO_SHG_DETAILS.registrationNote}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-100 px-3 py-1 text-xs font-semibold text-forest-900">
          <ShieldCheck className="h-3.5 w-3.5 text-leaf-700" />
          SHG Collective (Demo)
        </span>
      </div>

      <dl className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-cream-50 p-4">
          <dt className="text-xs font-medium text-earth-600">
            Registered Gatherers
          </dt>
          <dd className="mt-1 text-sm font-semibold text-forest-950">
            {DEMO_SHG_DETAILS.activeCollectors}
          </dd>
        </div>
        <div className="rounded-xl bg-cream-50 p-4">
          <dt className="text-xs font-medium text-earth-600">
            Aggregation Hub
          </dt>
          <dd className="mt-1 text-sm font-semibold text-forest-950">
            {DEMO_SHG_DETAILS.aggregationHub}
          </dd>
        </div>
        <div className="rounded-xl bg-cream-50 p-4">
          <dt className="text-xs font-medium text-earth-600">
            Seasonal Produce Focus
          </dt>
          <dd className="mt-1 text-sm font-semibold text-forest-950">
            {DEMO_SHG_DETAILS.seasonalFocus}
          </dd>
        </div>
        <div className="rounded-xl bg-cream-50 p-4">
          <dt className="text-xs font-medium text-earth-600">
            Settlement Cadence
          </dt>
          <dd className="mt-1 text-sm font-semibold text-forest-950">
            {DEMO_SHG_DETAILS.settlementCadence}
          </dd>
        </div>
      </dl>
    </section>
  );
}

export function SupportPanel() {
  return (
    <section className="rounded-2xl border border-sage-border/70 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-warm-border pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-leaf-100 text-forest-900 ring-1 ring-sage-border">
            <HelpCircle className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-xl font-semibold text-forest-950">
              Help &amp; Community Support
            </h2>
            <p className="text-sm text-earth-600">
              Assistance placeholders for forest collectors and SHG coordinators
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-warm-border bg-cream-50 p-4">
          <Phone className="h-4 w-4 text-leaf-700" />
          <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-earth-600">
            Helpline Placeholder
          </p>
          <p className="mt-1 font-mono text-sm font-semibold text-forest-950">
            1800-000-SAMAGNA (Demo)
          </p>
        </div>
        <div className="rounded-xl border border-warm-border bg-cream-50 p-4">
          <Mail className="h-4 w-4 text-leaf-700" />
          <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-earth-600">
            Support Email
          </p>
          <p className="mt-1 text-sm font-semibold text-forest-950">
            community-desk@samagna.example
          </p>
        </div>
        <div className="rounded-xl border border-warm-border bg-cream-50 p-4">
          <MapPin className="h-4 w-4 text-leaf-700" />
          <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-earth-600">
            Cluster Field Desk
          </p>
          <p className="mt-1 text-sm font-semibold text-forest-950">
            Regional Van Dhan Hub (Placeholder)
          </p>
        </div>
      </div>
    </section>
  );
}
