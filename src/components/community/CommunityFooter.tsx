import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { SamagnaLogo } from "@/components/brand/SamagnaLogo";

export function CommunityFooter() {
  return (
    <footer className="mt-10 border-t border-warm-border bg-white px-5 py-8 sm:px-8">
      <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-2 lg:grid-cols-4">
        {/* SAMAGNA Information */}
        <div>
          <SamagnaLogo variant="dark" showSubtitle size="sm" href="/" />
          <p className="mt-3 text-xs leading-relaxed text-earth-600">
            SAMAGNA Community Portal empowers forest gatherers and SHG
            collectives with clear harvest intake records, tracking visibility,
            and fair market reference workflows.
          </p>
        </div>

        {/* Navigation */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-forest-900">
            Navigation
          </h3>
          <ul className="mt-3 space-y-2 text-xs text-earth-700">
            <li>
              <Link href="/" className="hover:text-leaf-700">
                SAMAGNA Homepage
              </Link>
            </li>
            <li>
              <Link href="/operations" className="hover:text-leaf-700">
                Operations Portal
              </Link>
            </li>
            <li>
              <Link href="/transparency" className="hover:text-leaf-700">
                Public Transparency Dashboard
              </Link>
            </li>
            <li>
              <Link href="/marketplace" className="hover:text-leaf-700">
                E-commerce Marketplace
              </Link>
            </li>
          </ul>
        </div>

        {/* Support */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-forest-900">
            Collector Support
          </h3>
          <ul className="mt-3 space-y-2 text-xs text-earth-700">
            <li>SHG Intake Onboarding Guide (Placeholder)</li>
            <li>Lot Verification &amp; Quality Standards</li>
            <li>Direct Settlement Schedule Info</li>
            <li>Grievance &amp; Field Desk Assistance</li>
          </ul>
        </div>

        {/* Contact Placeholders */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-forest-900">
            Contact Placeholders
          </h3>
          <ul className="mt-3 space-y-2.5 text-xs text-earth-700">
            <li className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 shrink-0 text-leaf-600" />
              <span>+91 0000-000-000 (Placeholder)</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 shrink-0 text-leaf-600" />
              <span>support@samagna.example</span>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf-600" />
              <span>Forest Cluster Facilitation Desk, Odisha (Placeholder)</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-8 flex max-w-7xl flex-col items-start justify-between gap-2 border-t border-warm-border pt-5 text-[11px] text-earth-600 sm:flex-row sm:items-center">
        <p>
          &copy; 2026 SAMAGNA Community Portal &bull; All dashboard records,
          market prices, and charts shown are demo data.
        </p>
        <p>Backend &amp; Supabase sync intentionally decoupled at this stage.</p>
      </div>
    </footer>
  );
}
