import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

// Same pattern checkoutAction (features/billing/actions.ts) already uses
// for host detection — Server Actions don't get a raw request object, so
// client IP/UA come from forwarded headers (set by Vercel/any real proxy;
// absent locally, which is fine — every caller treats a null IP as
// "unknown", not an error).
export async function getClientIp(): Promise<string | null> {
  const headersList = await headers();
  return (
    headersList.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headersList.get("x-real-ip") ??
    null
  );
}

export async function getUserAgent(): Promise<string | null> {
  const headersList = await headers();
  return headersList.get("user-agent");
}

export interface LogAuthEventInput {
  profileId?: string | null;
  schoolId?: string | null;
  email?: string | null;
  eventType: string;
  metadata?: Record<string, unknown>;
}

// Insert-only, service-role — auth_events has no client-writable RLS
// policy (0041), matching the billing_events/platform_audit_logs pattern.
export async function logAuthEvent(input: LogAuthEventInput) {
  const admin = createAdminClient();
  const [ip, userAgent] = await Promise.all([getClientIp(), getUserAgent()]);

  try {
    await admin.from("auth_events").insert({
      profile_id: input.profileId ?? null,
      school_id: input.schoolId ?? null,
      email: input.email ?? null,
      event_type: input.eventType,
      ip,
      user_agent: userAgent,
      metadata: input.metadata ?? null,
    });
  } catch {
    // Auth flows must never fail because logging failed — a malformed IP
    // or a transient DB hiccup here shouldn't block sign-in/sign-out.
  }
}
