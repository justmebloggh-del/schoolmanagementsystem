import type { SubscriptionStatus } from "@/types/database";

export interface SubscriptionAccessInput {
  status: SubscriptionStatus;
  trialEndsAt: string | null;
  gracePeriodEndsAt: string | null;
}

// Pure, edge-runtime-safe (no DB calls) — used by both proxy.ts (a fast
// cache-column check) and the student/teacher portal layouts. A school in
// its grace period keeps access; only a truly expired trial, a canceled
// subscription, or an exhausted grace period locks premium features.
export function isSubscriptionLocked({
  status,
  trialEndsAt,
  gracePeriodEndsAt,
}: SubscriptionAccessInput): boolean {
  const now = Date.now();

  if (status === "trialing") {
    return trialEndsAt != null && new Date(trialEndsAt).getTime() < now;
  }
  if (status === "past_due") {
    return gracePeriodEndsAt != null && new Date(gracePeriodEndsAt).getTime() < now;
  }
  if (status === "canceled" || status === "paused") {
    return true;
  }
  // "active"
  return false;
}

// Separate from subscription state on purpose: this is Gaffer choosing to
// suspend a school (abuse, non-payment escalation, policy violation), not
// the school choosing to pause itself. Keeping it out of
// isSubscriptionLocked lets /billing show the right message for each case
// instead of the generic "pay your bill" banner.
export function isPlatformSuspended(platformSuspendedAt: string | null): boolean {
  return platformSuspendedAt != null;
}

// Admin-dashboard paths that stay reachable even when locked: the school
// must always be able to see its bill and fix the problem.
export const BILLING_ALLOWED_ADMIN_PATHS = ["/dashboard", "/billing", "/settings", "/support"];

export function isAdminPathLockExempt(pathname: string): boolean {
  return BILLING_ALLOWED_ADMIN_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}
