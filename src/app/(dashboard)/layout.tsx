import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { portalHomeForRole } from "@/lib/portal";
import type { Role, SubscriptionStatus } from "@/types/database";
import { isSubscriptionLocked } from "@/features/billing/access";
import { signOut } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { PlatformSuspendedNotice } from "@/components/portal/subscription-locked-notice";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "full_name, role, is_active, schools(name, logo_url, primary_color, platform_suspended_at, platform_suspension_reason, subscription_status, trial_ends_at, grace_period_ends_at)",
    )
    .eq("id", user.id)
    .single<{
      full_name: string;
      role: string;
      is_active: boolean;
      schools: {
        name: string;
        logo_url: string | null;
        primary_color: string | null;
        platform_suspended_at: string | null;
        platform_suspension_reason: string | null;
        subscription_status: SubscriptionStatus;
        trial_ends_at: string | null;
        grace_period_ends_at: string | null;
      } | null;
    }>();

  if (!profile) {
    redirect("/sign-in");
  }

  // The admin dashboard is for staff; students and teachers have their own
  // portals and never land here.
  const portalHome = portalHomeForRole(profile.role as Role);
  if (portalHome !== "/dashboard") {
    redirect(portalHome);
  }

  if (!profile.is_active) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4">
        <div className="w-full max-w-md space-y-4 rounded-lg border bg-background p-8 text-center shadow-sm">
          <div className="text-lg font-bold text-primary">Gaffer</div>
          <h1 className="text-xl font-semibold">Waiting for approval</h1>
          <p className="text-sm text-muted-foreground">
            Your request to join{" "}
            <span className="font-medium text-foreground">
              {profile.schools?.name ?? "this school"}
            </span>{" "}
            as {profile.role.replace(/_/g, " ")} is pending review. An administrator
            needs to approve it before you can access the dashboard.
          </p>
          <form action={signOut}>
            <Button type="submit" variant="outline" className="w-full">
              Sign out
            </Button>
          </form>
        </div>
      </div>
    );
  }

  // School accent color overrides the theme's --primary for this subtree.
  const readOnly = profile.schools
    ? isSubscriptionLocked({
        status: profile.schools.subscription_status,
        trialEndsAt: profile.schools.trial_ends_at,
        gracePeriodEndsAt: profile.schools.grace_period_ends_at,
      })
    : false;

  // The old default blue is treated as "no choice made" so the Gaffer green shows.
  const customColor =
    profile.schools?.primary_color && profile.schools.primary_color.toUpperCase() !== "#0F4C81"
      ? profile.schools.primary_color
      : null;
  const brandStyle = customColor
    ? ({ "--primary": customColor } as React.CSSProperties)
    : undefined;

  return (
    <div className="flex min-h-screen" style={brandStyle}>
      <Sidebar />
      <div className="flex min-h-screen flex-1 flex-col">
        <Topbar
          schoolName={profile.schools?.name ?? ""}
          fullName={profile.full_name}
          role={profile.role}
          logoUrl={profile.schools?.logo_url}
        />
        <main className="flex-1 bg-muted/20 p-6">
          {readOnly && !profile.schools?.platform_suspended_at && (
            <div role="status" className="mb-4 rounded-xl border border-gold-500 bg-gold-50 p-4 text-sm text-gold-700">
              Your subscription has lapsed, so this workspace is read-only. You can still view and export every record.{" "}
              <a href="/billing" className="font-medium underline">Renew to make changes again</a>.
            </div>
          )}
          {profile.schools?.platform_suspended_at ? (
            <PlatformSuspendedNotice reason={profile.schools.platform_suspension_reason} />
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
