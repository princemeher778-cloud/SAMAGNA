import type { DemoAccountPreset } from "@/data/demo-accounts";
import type {
  CommunityId,
  PreviewUserSession,
  UserRole,
  VerificationStatus,
} from "@/types/auth";

export const PREVIEW_SESSION_STORAGE_KEY = "samagna_dev_preview_session_v1";

/**
 * Future Supabase Integration Contract:
 * Replace this preview session adapter with Supabase Auth (`supabase.auth.getUser()`)
 * + server-side PostgreSQL queries on `profiles`, `community_memberships`, and `role_requests`,
 * paired with Next.js Middleware / Server Component verification.
 */
export function createEmptyPreviewSession(
  fullName: string,
  email: string,
): PreviewUserSession {
  return {
    userId: "dev-preview-user",
    fullName: fullName.trim() || "SAMAGNA Preview User",
    email: email.trim(),
    selectedCommunityId: null,
    requestedRole: null,
    approvedRole: null,
    verificationStatus: "PENDING_APPROVAL",
    verificationNote:
      "Awaiting backend/admin verification before protected role access is granted.",
    onboardingCompleted: false,
    isDevelopmentPreview: true,
    preferredLanguage: "English",
    emailNotifications: true,
    smsAlerts: false,
  };
}

export function applyCommunitySelection(
  session: PreviewUserSession,
  communityId: CommunityId,
): PreviewUserSession {
  return {
    ...session,
    selectedCommunityId: communityId,
    // Reset role selection if changing community so incompatible roles cannot linger
    requestedRole: null,
    approvedRole: null,
    verificationStatus: "PENDING_APPROVAL",
    onboardingCompleted: false,
  };
}

/**
 * Security Rule:
 * Selecting a role during onboarding ALWAYS creates a PENDING_APPROVAL request.
 * Privileged or operational roles are NEVER auto-approved on the client.
 */
export function submitRoleRequest(
  session: PreviewUserSession,
  requestedRole: UserRole,
): PreviewUserSession {
  return {
    ...session,
    requestedRole,
    approvedRole: null,
    verificationStatus: "PENDING_APPROVAL",
    verificationNote:
      "Role request submitted in Development Preview. Pending administrator verification.",
    onboardingCompleted: true,
  };
}

/**
 * Development-Preview-Only Simulation Helper:
 * Lets reviewers inspect all 4 verification states (Pending, Approved, Rejected,
 * Additional info required) while backend Supabase verification is not connected.
 * In production, ONLY verified backend/admin policies may transition status to APPROVED.
 */
export function simulatePreviewVerificationStatus(
  session: PreviewUserSession,
  status: VerificationStatus,
): PreviewUserSession {
  const role = session.requestedRole;

  if (status === "APPROVED" && role) {
    return {
      ...session,
      verificationStatus: "APPROVED",
      approvedRole: role,
      verificationNote:
        "Development Preview Simulation: Approved status preview active (not real server authentication).",
    };
  }

  if (status === "REJECTED") {
    return {
      ...session,
      verificationStatus: "REJECTED",
      approvedRole: null,
      verificationNote:
        "Sample Reviewer Note: Cluster membership could not be matched with submitted center records.",
    };
  }

  if (status === "ADDITIONAL_INFO_REQUIRED") {
    return {
      ...session,
      verificationStatus: "ADDITIONAL_INFO_REQUIRED",
      approvedRole: null,
      verificationNote:
        "Sample Reviewer Note: Please provide your SHG/Cluster authorization reference code.",
    };
  }

  return {
    ...session,
    verificationStatus: "PENDING_APPROVAL",
    approvedRole: null,
    verificationNote:
      "Role request is pending verification by an authorized SAMAGNA administrator.",
  };
}

/**
 * Preview-Only Demo Explorer Helper:
 * Populates a client-only Development Preview session for one of the 13 demo
 * roles so reviewers can explore role-specific dashboards without Supabase.
 * Does NOT perform authentication or grant production permissions.
 */
export function createApprovedDemoPreviewSession(
  preset: DemoAccountPreset,
): PreviewUserSession {
  return {
    userId: `demo-preview-${preset.role.toLowerCase()}`,
    fullName: preset.fullName,
    email: preset.email,
    selectedCommunityId: preset.communityId,
    requestedRole: preset.role,
    approvedRole: preset.role,
    verificationStatus: "APPROVED",
    verificationNote:
      "DEMO MODE – Sample data only. Preview-only identity; not connected to Supabase or production permissions.",
    onboardingCompleted: true,
    isDevelopmentPreview: true,
    preferredLanguage: "English",
    emailNotifications: true,
    smsAlerts: false,
  };
}
