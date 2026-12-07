import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { portalHomeForRole } from "@/lib/portal";
import type { Role, SubscriptionStatus } from "@/types/database";
import { isPlatformSuspended, isSubscriptionLocked } from "@/features/billing/access";
import { PortalShell } from "@/components/portal/portal-shell";
import {
  PlatformSuspendedNotice,
  SubscriptionLockedNotice,
} from "@/components/portal/subscription-locked-notice";

const NAV = [
  { label: "Overview", href: "/teacher" },
  { label: "My Classes", href: "/teacher/classes" },
  { label: "Attendance", href: "/teacher/attendance" },
  { label: "Assignments", href: "/teacher/assignments" },
  { label: "Exams", href: "/teacher/exams" },
  { label: "Announcements", href: "/teacher/announcements" },
  { label: "Reports", href: "/teacher/reports" },
  { label: "Leave", href: "/teacher/leave" },
  { label: "Timetable", href: "/teacher/timetable" },
  { label: "My Signature", href: "/teacher/profile" },
];

export default async function TeacherPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "full_name, role, is_active, schools(name, logo_url, primary_color, subscription_status, trial_ends_at, grace_period_ends_at, platform_suspended_at, platform_suspension_reason)",
    )
    .eq("id", user.id)
    .single<{
      full_name: string;
      role: Role;
      is_active: boolean;
      schools: {
        name: string;
        logo_url: string | null;
        primary_color: string | null;
        subscription_status: SubscriptionStatus;
        trial_ends_at: string | null;
        grace_period_ends_at: string | null;
        platform_suspended_at: string | null;
        platform_suspension_reason: string | null;
      } | null;
    }>();

  if (!profile || !profile.is_active) redirect("/sign-in");
  if (profile.role !== "teacher" && profile.role !== "class_teacher") {
    redirect(portalHomeForRole(profile.role));
  }

  const suspended = isPlatformSuspended(profile.schools?.platform_suspended_at ?? null);
  const locked = profile.schools
    ? isSubscriptionLocked({
        status: profile.schools.subscription_status,
        trialEndsAt: profile.schools.trial_ends_at,
        gracePeriodEndsAt: profile.schools.grace_period_ends_at,
      })
    : false;

  return (
    <PortalShell
      portalLabel="Staff Portal"
      schoolName={profile.schools?.name ?? ""}
      userName={profile.full_name}
      navItems={NAV}
      logoUrl={profile.schools?.logo_url}
      primaryColor={profile.schools?.primary_color}
    >
      {suspended ? (
        <PlatformSuspendedNotice reason={profile.schools?.platform_suspension_reason ?? null} />
      ) : locked ? (
        <SubscriptionLockedNotice />
      ) : (
        children
      )}
    </PortalShell>
  );
}
