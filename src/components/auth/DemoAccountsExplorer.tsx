"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  FlaskConical,
  Search,
  ShieldAlert,
} from "lucide-react";
import { useAuthPreview } from "@/components/auth/AuthPreviewProvider";
import {
  DEMO_ACCOUNT_PRESETS,
  type DemoAccountPreset,
} from "@/data/demo-accounts";
import { getCommunityById, getDashboardPathForRole } from "@/data/roles";
import { setDemoPreviewCookie } from "@/lib/auth/demo-preview";

export function DemoAccountsExplorer() {
  const router = useRouter();
  const { enterDemoRolePreview } = useAuthPreview();

  const [isExpanded, setIsExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedRole, setCopiedRole] = useState<string | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleAccounts = normalizedQuery
    ? DEMO_ACCOUNT_PRESETS.filter(
        (account) =>
          account.roleName.toLowerCase().includes(normalizedQuery) ||
          account.role.toLowerCase().includes(normalizedQuery) ||
          account.email.toLowerCase().includes(normalizedQuery),
      )
    : DEMO_ACCOUNT_PRESETS;

  const handleCopyCredentials = async (account: DemoAccountPreset) => {
    const payload = `Role: ${account.role}\nEmail: ${account.email}\nPassword: ${account.demoPassword}`;
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedRole(account.role);
      window.setTimeout(() => {
        setCopiedRole((current) =>
          current === account.role ? null : current,
        );
      }, 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const handleExploreDemo = (account: DemoAccountPreset) => {
    setDemoPreviewCookie(account.role);
    enterDemoRolePreview(account);
    router.push(getDashboardPathForRole(account.role));
  };

  return (
    <section
      aria-labelledby="demo-accounts-heading"
      className="mt-6 w-full max-w-md rounded-3xl border border-sage-border bg-white shadow-sm"
    >
      {/* Expandable Trigger Header */}
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
        aria-controls="demo-accounts-panel"
        className="flex w-full items-center justify-between gap-3 rounded-3xl px-6 py-4 text-left transition-colors hover:bg-cream-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf-500"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-950 ring-1 ring-amber-300/70">
              <FlaskConical className="h-3 w-3" />
              DEMO MODE – Sample data only
            </span>
          </div>
          <h2
            id="demo-accounts-heading"
            className="mt-2 font-display text-lg font-semibold text-forest-950"
          >
            Demo Accounts – Explore All Roles
          </h2>
          <p className="mt-0.5 text-xs text-earth-600">
            Expand to preview any of the 13 role-specific dashboards in
            Development Preview.
          </p>
        </div>

        <span className="flex shrink-0 items-center gap-2">
          <span className="hidden rounded-lg bg-leaf-100 px-2 py-1 font-mono text-[11px] font-semibold text-forest-900 sm:inline-block">
            13 Roles
          </span>
          <ChevronDown
            className={`h-5 w-5 text-forest-900 transition-transform duration-200 ${
              isExpanded ? "rotate-180" : ""
            }`}
          />
        </span>
      </button>

      {/* Collapsible Content */}
      {isExpanded && (
        <div
          id="demo-accounts-panel"
          className="border-t border-warm-border px-5 pb-5 pt-4 sm:px-6"
        >
          <div className="rounded-2xl border border-warm-border bg-cream-50 p-3.5 text-xs leading-relaxed text-earth-700">
            <div className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-forest-800" />
              <p>
                <strong className="font-semibold text-forest-950">
                  Preview-Only Identities:
                </strong>{" "}
                Separate from the Sign In form above. These demo credentials do
                not connect to Supabase, do not create real accounts, and never
                grant production permissions.
              </p>
            </div>
          </div>

          {/* Search Filter */}
          <div className="relative mt-3.5">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-earth-600"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter roles (e.g. Collector, Auditor, Buyer)..."
              aria-label="Filter demo accounts by role or email"
              className="w-full rounded-xl border border-warm-border bg-cream-50/50 py-2 pl-9 pr-3 text-xs text-forest-950 placeholder:text-earth-600/70 focus:border-leaf-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-leaf-500/20"
            />
          </div>

          {/* Scrollable List of All 13 Demo Accounts */}
          <div className="mt-3.5 max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
            {visibleAccounts.map((account) => {
              const community = getCommunityById(account.communityId);
              const isCopied = copiedRole === account.role;

              return (
                <article
                  key={account.role}
                  className="rounded-2xl border border-warm-border bg-cream-50/60 p-3.5 transition-colors hover:border-leaf-500/45 hover:bg-white"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-semibold text-forest-950">
                        {account.roleName}
                      </h3>
                      <p className="text-[11px] font-medium text-leaf-700">
                        {community?.title}
                      </p>
                    </div>
                    <span className="rounded-md bg-forest-900 px-2 py-0.5 font-mono text-[10px] font-semibold text-cream-50">
                      {account.role}
                    </span>
                  </div>

                  <div className="mt-2.5 rounded-xl border border-warm-border/80 bg-white px-3 py-2 font-mono text-[11px] text-earth-800">
                    <div className="truncate">
                      <span className="text-earth-600">ID:</span>{" "}
                      {account.email}
                    </div>
                    <div className="mt-0.5 truncate">
                      <span className="text-earth-600">PW:</span>{" "}
                      {account.demoPassword}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleExploreDemo(account)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-forest-900 px-3 py-2 text-xs font-semibold text-cream-50 transition-colors hover:bg-leaf-600"
                    >
                      Explore Demo
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyCredentials(account)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sage-border bg-white px-3 py-2 text-xs font-semibold text-forest-900 transition-colors hover:bg-leaf-100"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-leaf-700" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy Credentials
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}

            {visibleAccounts.length === 0 && (
              <p className="py-4 text-center text-xs text-earth-600">
                No demo roles matched &ldquo;{searchQuery}&rdquo;.
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
