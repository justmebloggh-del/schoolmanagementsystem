import { createAdminClient } from "@/lib/supabase/admin";
import { getClientIp } from "./events";

const LOGIN_LOCKOUT_THRESHOLD = 5;
const LOGIN_LOCKOUT_WINDOW_MINUTES = 15;
const SIGNUP_RATE_LIMIT_THRESHOLD = 10;
const SIGNUP_RATE_LIMIT_WINDOW_MINUTES = 15;

// Counts rows in a time window rather than storing a separate lock-expiry
// column — the count itself is naturally time-boxed and self-expires, so
// no cron/cleanup job is needed to "unlock" anyone.
async function countRecentEvents(params: {
  eventType: string;
  windowMinutes: number;
  email?: string;
  ip?: string;
}): Promise<number> {
  const admin = createAdminClient();
  const since = new Date(Date.now() - params.windowMinutes * 60_000).toISOString();

  let query = admin
    .from("auth_events")
    .select("id", { count: "exact", head: true })
    .eq("event_type", params.eventType)
    .gte("created_at", since);

  if (params.email) query = query.eq("email", params.email);
  if (params.ip) query = query.eq("ip", params.ip);

  const { count } = await query;
  return count ?? 0;
}

// Checked before ever calling supabase.auth.signInWithPassword — a locked
// email is rejected without touching Supabase Auth at all, so continued
// guessing never gets a chance at the real password.
export async function isLoginLocked(email: string): Promise<boolean> {
  const count = await countRecentEvents({
    eventType: "failed_login",
    windowMinutes: LOGIN_LOCKOUT_WINDOW_MINUTES,
    email,
  });
  return count >= LOGIN_LOCKOUT_THRESHOLD;
}

// Basic anti-automation for account creation — not full bot detection,
// just a ceiling on how many signups one IP can attempt in a short window.
export async function isSignupRateLimited(): Promise<boolean> {
  const ip = await getClientIp();
  if (!ip) return false; // no IP visible (e.g. local dev) — nothing to key on
  const count = await countRecentEvents({
    eventType: "signup_attempt",
    windowMinutes: SIGNUP_RATE_LIMIT_WINDOW_MINUTES,
    ip,
  });
  return count >= SIGNUP_RATE_LIMIT_THRESHOLD;
}
