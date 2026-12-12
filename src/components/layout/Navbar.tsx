"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { SamagnaLogo } from "@/components/brand/SamagnaLogo";
import { PRIMARY_NAV_ITEMS } from "@/data/samagna";

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-warm-border bg-ivory-50">
      <div className="mx-auto flex h-18 max-w-[1240px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <SamagnaLogo variant="dark" showSubtitle />

        {/* Clean Horizontal Desktop Navigation */}
        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {PRIMARY_NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-earth-700 transition-colors hover:bg-sand-100 hover:text-forest-950"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Sign In Action */}
        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/community"
            className="rounded-md border border-warm-border bg-white px-3.5 py-2 text-sm font-semibold text-forest-950 transition-colors hover:bg-sand-100"
          >
            Community Portal
          </Link>
          <Link
            href="/login"
            className="rounded-md bg-forest-950 px-4 py-2 text-sm font-semibold text-ivory-50 transition-colors hover:bg-canopy-800"
          >
            Sign In
          </Link>
        </div>

        {/* Mobile / Tablet Menu Button (min 44px touch target) */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-primary-nav"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-warm-border bg-white text-forest-950 lg:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-primary-nav"
          aria-label="Mobile Navigation"
          className="border-t border-warm-border bg-white px-4 py-4 lg:hidden"
        >
          <ul className="space-y-1">
            {PRIMARY_NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center rounded-md px-3 py-2 text-base font-medium text-forest-950 hover:bg-ivory-50"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-4 grid gap-2.5 border-t border-warm-border pt-4 sm:grid-cols-2">
            <Link
              href="/community"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center justify-center rounded-md border border-warm-border bg-ivory-50 px-4 py-2.5 text-sm font-semibold text-forest-950"
            >
              Community Portal
            </Link>
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center justify-center rounded-md bg-forest-950 px-4 py-2.5 text-sm font-semibold text-ivory-50"
            >
              Sign In
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
