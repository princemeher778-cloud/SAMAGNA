"use client";

import { Globe, Layers, Sparkles } from "lucide-react";
import { useInterfacePreferences } from "@/components/preferences/InterfacePreferencesProvider";
import { SUPPORTED_LOCALES, type SupportedLocale } from "@/lib/i18n";

interface ModeAndLanguageSwitcherProps {
  compact?: boolean;
  showDescriptions?: boolean;
}

export function ModeAndLanguageSwitcher({
  compact = false,
  showDescriptions = false,
}: ModeAndLanguageSwitcherProps) {
  const { mode, setMode, locale, setLocale, messages } =
    useInterfacePreferences();

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {/* Easy Mode / Standard Mode Toggle */}
      <div
        role="group"
        aria-label="Interface Mode"
        className="inline-flex rounded-md border border-warm-border bg-ivory-50 p-1"
      >
        <button
          type="button"
          onClick={() => setMode("easy")}
          aria-pressed={mode === "easy"}
          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
            mode === "easy"
              ? "bg-forest-950 text-ivory-50"
              : "text-forest-950 hover:bg-sand-100"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{messages.mode.easyLabel}</span>
        </button>
        <button
          type="button"
          onClick={() => setMode("standard")}
          aria-pressed={mode === "standard"}
          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
            mode === "standard"
              ? "bg-forest-950 text-ivory-50"
              : "text-forest-950 hover:bg-sand-100"
          }`}
        >
          <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{messages.mode.standardLabel}</span>
        </button>
      </div>

      {/* Language Selector (English / Odia / Hindi) */}
      <div className="inline-flex items-center gap-1.5 rounded-md border border-warm-border bg-white px-2.5 py-1">
        <Globe className="h-3.5 w-3.5 text-canopy-800" aria-hidden="true" />
        <label htmlFor="samagna-locale-select" className="sr-only">
          {messages.mode.languageLabel}
        </label>
        <select
          id="samagna-locale-select"
          value={locale}
          onChange={(e) => setLocale(e.target.value as SupportedLocale)}
          className="min-h-[36px] bg-transparent pr-1 text-xs font-semibold text-forest-950 focus:outline-none"
        >
          {SUPPORTED_LOCALES.map((item) => (
            <option key={item.code} value={item.code}>
              {compact ? item.nativeLabel : `${item.nativeLabel} (${item.label})`}
            </option>
          ))}
        </select>
      </div>

      {showDescriptions && (
        <p className="w-full text-xs text-earth-600">
          {mode === "easy"
            ? messages.mode.easyHint
            : messages.mode.standardHint}
        </p>
      )}
    </div>
  );
}
