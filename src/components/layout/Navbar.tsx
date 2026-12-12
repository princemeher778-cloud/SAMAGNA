"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Menu, X } from "lucide-react";
import { SamagnaLogo } from "@/components/brand/SamagnaLogo";
import { PortalIcon } from "@/components/ui/PortalIcon";
import { PRIMARY_NAV_ITEMS, SAMAGNA_PORTALS } from "@/data/samagna";

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [portalsMenuOpen, setPortalsMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setPortalsMenuOpen(false);
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setPortalsMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-warm-border bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <SamagnaLogo variant="dark" showSubtitle />

        {/* Desktop Navigation */}
        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {PRIMARY_NAV_ITEMS.filter((item) => item.label !== "Portals").map(
            (item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-earth-700 transition-colors hover:bg-leaf-100/70 hover:text-forest-950"
              >
                {item.label}
              </Link>
            ),
          )}

          {/* Portals Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setPortalsMenuOpen((prev) => !prev)}
              aria-expanded={portalsMenuOpen}
              aria-haspopup="menu"
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-earth-700 transition-colors hover:bg-leaf-100/70 hover:text-forest-950"
            >
              Portals
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${
                  portalsMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {portalsMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-80 rounded-2xl border border-warm-border bg-white p-2 shadow-xl ring-1 ring-forest-950/5"
              >
                <div className="px-3 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-leaf-700">
                  SAMAGNA Ecosystem Portals
                </div>
                <div className="space-y-1">
                  {SAMAGNA_PORTALS.map((portal) => (
                    <Link
                      key={portal.id}
                      href={portal.href}
                      role="menuitem"
                      onClick={() => setPortalsMenuOpen(false)}
                      className="flex items-start gap-3 rounded-xl p-2.5 transition-colors hover:bg-cream-50"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-leaf-100 text-forest-800">
                        <PortalIcon icon={portal.icon} className="h-4 w-4" />
                      </span>
                      <span className="flex flex-col">
                        <span className="text-sm font-semibold text-forest-950">
                          {portal.name}
                        </span>
                        <span className="text-xs text-earth-600">
                          {portal.audience}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
                <div className="mt-2 border-t border-warm-border pt-2">
                  <Link
                    href="/#portals"
                    onClick={() => setPortalsMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-center text-xs font-semibold text-leaf-700 hover:bg-leaf-100/60"
                  >
                    View All Portal Overviews
                  </Link>
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <Link
            href="/public-transparency"
            className="rounded-xl border border-sage-border bg-cream-50 px-3.5 py-2 text-sm font-semibold text-forest-900 transition-colors hover:bg-leaf-100"
          >
            Public Transparency
          </Link>
          <Link
            href="/marketplace"
            className="rounded-xl border border-warm-border bg-white px-3.5 py-2 text-sm font-semibold text-forest-900 transition-colors hover:bg-cream-50"
          >
            Marketplace
          </Link>
          <Link
            href="/login"
            className="rounded-xl bg-forest-900 px-4 py-2 text-sm font-semibold text-cream-50 shadow-sm transition-colors hover:bg-leaf-600"
          >
            Sign In
          </Link>
        </div>

        {/* Mobile / Tablet Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation-drawer"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-warm-border bg-cream-50 text-forest-950 transition-colors hover:bg-leaf-100 lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile & Tablet Drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation-drawer"
          className="border-t border-warm-border bg-white px-4 pb-6 pt-4 shadow-lg lg:hidden sm:px-6"
        >
          <div className="space-y-1">
            {PRIMARY_NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3.5 py-2.5 text-base font-medium text-forest-950 transition-colors hover:bg-cream-50"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mt-4 border-t border-warm-border pt-4">
            <p className="px-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-leaf-700">
              Five Portals
            </p>
            <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {SAMAGNA_PORTALS.map((portal) => (
                <Link
                  key={portal.id}
                  href={portal.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-xl border border-warm-border/70 bg-cream-50/70 px-3 py-2.5 transition-colors hover:border-leaf-500/40 hover:bg-leaf-100/60"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-leaf-100 text-forest-800">
                    <PortalIcon icon={portal.icon} className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-semibold text-forest-950">
                    {portal.name}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2">
            <Link
              href="/public-transparency"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl border border-sage-border bg-cream-50 px-2.5 py-2.5 text-center text-xs font-semibold text-forest-900"
            >
              Public Transparency
            </Link>
            <Link
              href="/marketplace"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl border border-warm-border bg-white px-2.5 py-2.5 text-center text-xs font-semibold text-forest-900"
            >
              Marketplace
            </Link>
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl bg-forest-900 px-2.5 py-2.5 text-center text-xs font-semibold text-cream-50"
            >
              Sign In
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
