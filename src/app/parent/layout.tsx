import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { portalHomeForRole } from "@/lib/portal";
import type { Role } from "@/types/database";
import { isPlatformSuspended } from "@/features/billing/access";
import { PortalShell } from "@/components/portal/portal-shell";
import { PlatformSuspendedNotice } from "@/components/portal/subscription-locked-notice";

const NAV = [{ label: "My children", href: "/parent" }];

// Parents keep access when a school's subscription lapses: they are not the
// customer, and their view of fees and results must not depend on the bill.
export default async function ParentPortalLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, is_active, schools(name, logo_url, primary_color, platform_suspended_at, platform_suspension_reason)")
    .eq("id", user.id)
    .single<{
      full_name: string;
      role: Role;
      is_active: boolean;
      schools: { name: string; logo_url: string | null; primary_color: string | null; platform_suspended_at: string | null; platform_suspension_reason: string | null } | null;
    }>();

  if (!profile || !profile.is_active) redirect("/sign-in");
  if (profile.role !== "parent") redirect(portalHomeForRole(profile.role));

  return (
    <PortalShell
      portalLabel="Parent Portal"
      schoolName={profile.schools?.name ?? ""}
      userName={profile.full_name}
      navItems={NAV}
      logoUrl={profile.schools?.logo_url}
      primaryColor={profile.schools?.primary_color}
    >
      {isPlatformSuspended(profile.schools?.platform_suspended_at ?? null) ? (
        <PlatformSuspendedNotice reason={profile.schools?.platform_suspension_reason ?? null} />
      ) : (
        children
      )}
    </PortalShell>
  );
}
