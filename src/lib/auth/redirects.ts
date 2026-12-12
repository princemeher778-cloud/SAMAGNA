/**
 * Validates that a post-auth redirect path is strictly a safe relative path
 * within the SAMAGNA application, preventing open-redirect vulnerabilities.
 */
export function sanitizeRedirectPath(
  candidate: string | null | undefined,
  fallback = "/dashboard/profile",
): string {
  if (!candidate) return fallback;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return fallback;
  if (trimmed.includes("://")) return fallback;
  return trimmed;
}
