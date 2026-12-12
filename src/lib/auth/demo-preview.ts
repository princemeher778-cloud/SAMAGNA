export const DEMO_PREVIEW_COOKIE = "samagna_demo_preview";

/**
 * Demo preview is only enabled in non-production environments or when explicitly
 * opted in via NEXT_PUBLIC_ENABLE_DEMO_PREVIEW="true".
 * Demo preview cookies are NEVER accepted by any `/api/*` endpoint.
 */
export function isDemoPreviewAllowed(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.NEXT_PUBLIC_ENABLE_DEMO_PREVIEW === "true"
  );
}

export function setDemoPreviewCookie(role: string): void {
  if (typeof document === "undefined") return;
  document.cookie = `${DEMO_PREVIEW_COOKIE}=${encodeURIComponent(role)}; path=/; SameSite=Lax`;
}

export function clearDemoPreviewCookie(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${DEMO_PREVIEW_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}
