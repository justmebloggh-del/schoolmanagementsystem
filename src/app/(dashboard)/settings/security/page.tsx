import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/page-header";
import { MfaCard } from "@/components/dashboard/mfa-card";
import { BackupCodesCard } from "@/components/dashboard/backup-codes-card";
import { SessionsCard } from "@/components/dashboard/sessions-card";
import { listMyTotpFactorsAction } from "@/features/security/mfa-actions";
import { getMySessions } from "@/features/security/sessions";
import { ADMIN_ROLES } from "@/lib/roles";
import type { Role } from "@/types/database";

const EVENT_LABEL: Record<string, string> = {
  login: "Signed in",
  logout: "Signed out",
  failed_login: "Failed sign-in attempt",
  signup_attempt: "Account created",
  mfa_enabled: "Two-factor authentication enabled",
  mfa_disabled: "Two-factor authentication disabled",
  backup_codes_generated: "Backup codes generated",
  backup_code_used: "Backup code used",
};

const MFA_ELIGIBLE_ROLES: Role[] = [...ADMIN_ROLES, "accountant", "super_admin"];

export default async function SecuritySettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single<{ role: Role }>();

  const mfaEligible = profile ? MFA_ELIGIBLE_ROLES.includes(profile.role) : false;

  const [factors, sessions, { count: remaining }, { data: activity }] = await Promise.all([
    listMyTotpFactorsAction(),
    getMySessions(),
    supabase.rpc("my_backup_codes_remaining").then((r) => ({ count: (r.data as number | null) ?? 0 })),
    supabase
      .from("auth_events")
      .select("id, event_type, ip, user_agent, created_at")
      .eq("profile_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20)
      .returns<{ id: string; event_type: string; ip: string | null; user_agent: string | null; created_at: string }[]>(),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Security" description="Manage two-factor authentication, sessions, and account activity." />

      {mfaEligible && <MfaCard factors={factors} />}
      {mfaEligible && <BackupCodesCard remaining={remaining} />}

      <SessionsCard sessions={sessions} />

      <Card>
        <CardHeader>
          <CardTitle>Recent activity</CardTitle>
          <CardDescription>Sign-in activity for your account.</CardDescription>
        </CardHeader>
        <CardContent>
          {activity && activity.length > 0 ? (
            <ul className="divide-y text-sm">
              {activity.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between py-2">
                  <span>{EVENT_LABEL[entry.event_type] ?? entry.event_type}</span>
                  <span className="text-muted-foreground">
                    {new Date(entry.created_at).toLocaleString()}
                    {entry.ip ? ` · ${entry.ip}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">No activity recorded yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
