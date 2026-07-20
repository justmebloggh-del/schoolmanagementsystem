import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { portalHomeForRole } from "@/lib/portal";
import type { Role } from "@/types/database";
import { PortalShell } from "@/components/portal/portal-shell";

const NAV = [
  { label: "Overview", href: "/student" },
  { label: "Assignments", href: "/student/assignments" },
  { label: "Materials", href: "/student/materials" },
  { label: "Attendance", href: "/student/attendance" },
  { label: "Results", href: "/student/results" },
  { label: "Finance", href: "/student/finance" },
  { label: "Library", href: "/student/library" },
  { label: "Announcements", href: "/student/announcements" },
  { label: "Leave", href: "/student/leave" },
  { label: "Profile", href: "/student/profile" },
];

export default async function StudentPortalLayout({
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
    .select("full_name, role, is_active, schools(name, logo_url, primary_color)")
    .eq("id", user.id)
    .single<{
      full_name: string;
      role: Role;
      is_active: boolean;
      schools: { name: string; logo_url: string | null; primary_color: string | null } | null;
    }>();

  if (!profile || !profile.is_active) redirect("/sign-in");
  if (profile.role !== "student") redirect(portalHomeForRole(profile.role));

  return (
    <PortalShell
      portalLabel="Student Portal"
      schoolName={profile.schools?.name ?? ""}
      userName={profile.full_name}
      navItems={NAV}
      logoUrl={profile.schools?.logo_url}
      primaryColor={profile.schools?.primary_color}
    >
      {children}
    </PortalShell>
  );
}
