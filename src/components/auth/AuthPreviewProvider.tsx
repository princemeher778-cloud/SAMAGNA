"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  applyCommunitySelection,
  createApprovedDemoPreviewSession,
  createEmptyPreviewSession,
  PREVIEW_SESSION_STORAGE_KEY,
  simulatePreviewVerificationStatus,
  submitRoleRequest,
} from "@/lib/auth/preview-session";
import type { DemoAccountPreset } from "@/data/demo-accounts";
import type {
  CommunityId,
  PreviewUserSession,
  UserRole,
  VerificationStatus,
} from "@/types/auth";

interface ProfilePreferencesUpdate {
  fullName?: string;
  preferredLanguage?: string;
  emailNotifications?: boolean;
  smsAlerts?: boolean;
}

interface AuthPreviewContextValue {
  session: PreviewUserSession | null;
  isHydrated: boolean;
  startPreviewSession: (fullName: string, email: string) => void;
  enterDemoRolePreview: (preset: DemoAccountPreset) => void;
  selectCommunity: (communityId: CommunityId) => void;
  requestRole: (role: UserRole) => void;
  simulateVerification: (status: VerificationStatus) => void;
  updateProfileSettings: (updates: ProfilePreferencesUpdate) => void;
  signOut: () => void;
}

const AuthPreviewContext = createContext<AuthPreviewContextValue | null>(null);
const SESSION_EVENT = "samagna-preview-session-change";

function subscribeToStore(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(SESSION_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SESSION_EVENT, callback);
  };
}

function getRawSessionSnapshot(): string | null {
  try {
    return window.sessionStorage.getItem(PREVIEW_SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

function getServerRawSnapshot(): string | null {
  return null;
}

function subscribeHydration() {
  return () => {};
}

function getClientHydrated() {
  return true;
}

function getServerHydrated() {
  return false;
}

function writeRawSession(next: PreviewUserSession | null) {
  try {
    if (next) {
      window.sessionStorage.setItem(
        PREVIEW_SESSION_STORAGE_KEY,
        JSON.stringify(next),
      );
    } else {
      window.sessionStorage.removeItem(PREVIEW_SESSION_STORAGE_KEY);
    }
    window.dispatchEvent(new Event(SESSION_EVENT));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

function parsePreviewSession(raw: string | null): PreviewUserSession | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as PreviewUserSession;
    return parsed && parsed.isDevelopmentPreview === true ? parsed : null;
  } catch {
    return null;
  }
}

export function AuthPreviewProvider({ children }: { children: ReactNode }) {
  const rawSession = useSyncExternalStore(
    subscribeToStore,
    getRawSessionSnapshot,
    getServerRawSnapshot,
  );
  const isHydrated = useSyncExternalStore(
    subscribeHydration,
    getClientHydrated,
    getServerHydrated,
  );

  const session = useMemo(() => parsePreviewSession(rawSession), [rawSession]);

  const startPreviewSession = useCallback(
    (fullName: string, email: string) => {
      writeRawSession(createEmptyPreviewSession(fullName, email));
    },
    [],
  );

  const enterDemoRolePreview = useCallback((preset: DemoAccountPreset) => {
    writeRawSession(createApprovedDemoPreviewSession(preset));
  }, []);

  const selectCommunity = useCallback((communityId: CommunityId) => {
    const current =
      parsePreviewSession(getRawSessionSnapshot()) ??
      createEmptyPreviewSession("Preview Member", "preview@samagna.org");
    writeRawSession(applyCommunitySelection(current, communityId));
  }, []);

  const requestRole = useCallback((role: UserRole) => {
    const current =
      parsePreviewSession(getRawSessionSnapshot()) ??
      createEmptyPreviewSession("Preview Member", "preview@samagna.org");
    writeRawSession(submitRoleRequest(current, role));
  }, []);

  const simulateVerification = useCallback((status: VerificationStatus) => {
    const current = parsePreviewSession(getRawSessionSnapshot());
    if (!current) return;
    writeRawSession(simulatePreviewVerificationStatus(current, status));
  }, []);

  const updateProfileSettings = useCallback(
    (updates: ProfilePreferencesUpdate) => {
      const current = parsePreviewSession(getRawSessionSnapshot());
      if (!current) return;
      writeRawSession({ ...current, ...updates });
    },
    [],
  );

  const signOut = useCallback(() => {
    writeRawSession(null);
  }, []);

  const value = useMemo<AuthPreviewContextValue>(
    () => ({
      session,
      isHydrated,
      startPreviewSession,
      enterDemoRolePreview,
      selectCommunity,
      requestRole,
      simulateVerification,
      updateProfileSettings,
      signOut,
    }),
    [
      session,
      isHydrated,
      startPreviewSession,
      enterDemoRolePreview,
      selectCommunity,
      requestRole,
      simulateVerification,
      updateProfileSettings,
      signOut,
    ],
  );

  return (
    <AuthPreviewContext.Provider value={value}>
      {children}
    </AuthPreviewContext.Provider>
  );
}

export function useAuthPreview(): AuthPreviewContextValue {
  const ctx = useContext(AuthPreviewContext);
  if (!ctx) {
    throw new Error("useAuthPreview must be used within AuthPreviewProvider");
  }
  return ctx;
}
