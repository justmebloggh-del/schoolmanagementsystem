import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database, SubscriptionStatus } from "@/types/database";
import { isAdminPathLockExempt, isPlatformSuspended, isSubscriptionLocked } from "@/features/billing/access";

// Exact-match public routes.
const PUBLIC_PATHS = ["/", "/sign-in", "/sign-up", "/privacy", "/terms", "/about", "/help", "/blog", "/features", "/pricing", "/contact"];
// Public route prefixes (e.g. dynamic marketing routes). Remember to add
// new public sections here — this list is not auto-derived from the router.
// /api/webhooks and /api/cron authenticate themselves (signature/shared
// secret) — an external payment provider or scheduler can't carry a user
// session, so they must never hit the sign-in redirect below.
const PUBLIC_PREFIXES = ["/features", "/help", "/blog", "/apply", "/api/webhooks", "/api/cron"];

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isPublicPath =
    PUBLIC_PATHS.includes(pathname) ||
    PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(`${prefix}/`));

  if (!user && !isPublicPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/sign-in";
    return NextResponse.redirect(url);
  }

  // Premium-module lock: an optimistic check against three cached columns
  // on `schools` (kept in sync by a trigger off `subscriptions`), not a
  // substitute for RLS. Portals and the always-open admin paths (billing,
  // settings, support, dashboard) are exempt so a locked-out school can
  // still see its bill and fix it. Full data reads stay behind RLS
  // regardless of what this redirect does.
  // Note the trailing slash: "/students" (the admin roster page) must NOT
  // match "/student" (the student portal) — a bug caught in E2E testing
  // let the admin roster slip through the lock entirely.
  const isPortalPath =
    pathname === "/student" ||
    pathname.startsWith("/student/") ||
    pathname === "/teacher" ||
    pathname.startsWith("/teacher/") ||
    pathname === "/parent" ||
    pathname.startsWith("/parent/") ||
    pathname === "/portal" ||
    pathname.startsWith("/portal/");

  if (user && !isPublicPath && !isPortalPath && !isAdminPathLockExempt(pathname)) {
    const { data: profile } = await supabase
      .from("profiles")
      .select(
        "schools(subscription_status, trial_ends_at, grace_period_ends_at, platform_suspended_at)",
      )
      .eq("id", user.id)
      .single<{
        schools: {
          subscription_status: SubscriptionStatus;
          trial_ends_at: string | null;
          grace_period_ends_at: string | null;
          platform_suspended_at: string | null;
        } | null;
      }>();

    const school = profile?.schools;
    if (school && isPlatformSuspended(school.platform_suspended_at)) {
      const url = request.nextUrl.clone();
      url.pathname = "/billing";
      url.searchParams.set("suspended", "1");
      return NextResponse.redirect(url);
    }

    // A lapsed subscription makes the dashboard read-only, never unreachable:
    // viewing and exporting records stays open, and only changes (form posts and
    // server actions) are sent to Billing. Core student records are never locked away.
    const isChange = request.method !== "GET" && request.method !== "HEAD";
    if (
      isChange &&
      school &&
      isSubscriptionLocked({
        status: school.subscription_status,
        trialEndsAt: school.trial_ends_at,
        gracePeriodEndsAt: school.grace_period_ends_at,
      })
    ) {
      const url = request.nextUrl.clone();
      url.pathname = "/billing";
      url.searchParams.set("locked", "1");
      // 303 turns the blocked change into a plain page view of Billing.
      return NextResponse.redirect(url, 303);
    }
  }

  return supabaseResponse;
}
