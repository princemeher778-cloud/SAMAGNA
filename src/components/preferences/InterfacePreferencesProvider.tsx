"use client";

import {
  createContext,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { getMessages, type SamagnaMessages, type SupportedLocale } from "@/lib/i18n";

export type InterfaceMode = "easy" | "standard";

interface StoredPreferences {
  mode: InterfaceMode;
  locale: SupportedLocale;
  guideDismissed: boolean;
}

interface InterfacePreferencesContextValue {
  mode: InterfaceMode;
  locale: SupportedLocale;
  guideDismissed: boolean;
  messages: SamagnaMessages;
  isHydrated: boolean;
  setMode: (mode: InterfaceMode) => void;
  setLocale: (locale: SupportedLocale) => void;
  dismissGuide: () => void;
  reopenGuide: () => void;
}

const STORAGE_KEY = "samagna.ui.preferences.v1";
const PREF_EVENT = "samagna-preferences-changed";

const DEFAULT_PREFS: StoredPreferences = {
  mode: "easy",
  locale: "en",
  guideDismissed: false,
};

let cachedRaw: string | null = null;
let cachedParsed: StoredPreferences = DEFAULT_PREFS;

function getSnapshot(): StoredPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = DEFAULT_PREFS;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw) as Partial<StoredPreferences>;
    cachedParsed = {
      mode: parsed.mode === "standard" ? "standard" : "easy",
      locale:
        parsed.locale === "or" || parsed.locale === "hi" ? parsed.locale : "en",
      guideDismissed: Boolean(parsed.guideDismissed),
    };
    return cachedParsed;
  } catch {
    return DEFAULT_PREFS;
  }
}

function getServerSnapshot(): StoredPreferences {
  return DEFAULT_PREFS;
}

function subscribe(callback: () => void) {
  window.addEventListener(PREF_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(PREF_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function writePrefs(next: StoredPreferences) {
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedParsed = next;
    window.dispatchEvent(new Event(PREF_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

const InterfacePreferencesContext =
  createContext<InterfacePreferencesContextValue | null>(null);

export function InterfacePreferencesProvider({
  children,
}: {
  children: ReactNode;
}) {
  const prefs = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const value: InterfacePreferencesContextValue = {
    mode: prefs.mode,
    locale: prefs.locale,
    guideDismissed: prefs.guideDismissed,
    messages: getMessages(prefs.locale),
    isHydrated: typeof window !== "undefined",
    setMode: (mode) => writePrefs({ ...prefs, mode }),
    setLocale: (locale) => writePrefs({ ...prefs, locale }),
    dismissGuide: () => writePrefs({ ...prefs, guideDismissed: true }),
    reopenGuide: () => writePrefs({ ...prefs, guideDismissed: false }),
  };

  return (
    <InterfacePreferencesContext.Provider value={value}>
      {children}
    </InterfacePreferencesContext.Provider>
  );
}

export function useInterfacePreferences() {
  const ctx = useContext(InterfacePreferencesContext);
  if (!ctx) {
    throw new Error(
      "useInterfacePreferences must be used inside InterfacePreferencesProvider",
    );
  }
  return ctx;
}
