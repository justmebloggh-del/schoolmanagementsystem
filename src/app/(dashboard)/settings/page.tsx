import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { JoinCodeCard } from "./join-code-card";
import { ApplyLinkCard } from "./apply-link-card";
import { BrandingCard } from "./branding-card";
import { PendingMembers } from "./pending-members";
import { AcademicTermsCard, type AcademicYearSummary } from "./academic-terms-card";
import { GradingScalesCard } from "./grading-scales-card";
import { SchoolProfileCard } from "./school-profile-card";
import { LoginAccountsCard } from "./login-accounts-card";
import { OnlinePaymentsCard } from "./online-payments-card";
import { providerConfigured } from "@/features/fee-payments/providers";
import { ADMIN_ROLES } from "@/lib/roles";
import type { GradingBand, Role } from "@/types/database";

const ACTION_VERB: Record<string, string> = {
  INSERT: "added",
  UPDATE: "updated",
  DELETE: "removed",
};

function article(tableName: string) {
  const singular = tableName.replace(/s$/, "");
  return /^[aeiou]/i.test(singular) ? "an" : "a";
}

export default async function SettingsPage() {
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
      "role, school_id, schools(name, slug, join_code, subscription_plan, logo_url, primary_color, motto, head_kg_primary_name, head_kg_primary_title, head_jhs_name, head_jhs_title, head_kg_primary_signature_url, head_jhs_signature_url, admission_number_prefix, online_payments_enabled, paystack_subaccount_code, hubtel_pos_id)",
    )
    .eq("id", user.id)
    .single<{
      role: string;
      school_id: string | null;
      schools: {
        name: string;
        slug: string;
        join_code: string;
        subscription_plan: string;
        logo_url: string | null;
        primary_color: string | null;
        online_payments_enabled: boolean;
        paystack_subaccount_code: string | null;
        hubtel_pos_id: string | null;
        motto: string | null;
        head_kg_primary_name: string | null;
        head_kg_primary_title: string;
        head_jhs_name: string | null;
        head_jhs_title: string;
        head_kg_primary_signature_url: string | null;
        head_jhs_signature_url: string | null;
        admission_number_prefix: string;
      } | null;
    }>();

  const headersList = await headers();
  const host = headersList.get("host") ?? "localhost:3000";
  const protocol = host.startsWith("localhost") ? "http" : "https";
  const applyUrl = profile?.schools?.slug
    ? `${protocol}://${host}/apply/${profile.schools.slug}`
    : null;

  const isAdmin = ADMIN_ROLES.includes((profile?.role ?? "") as Role);

  const { data: pending } = isAdmin
    ? await supabase
        .from("profiles")
        .select("id, full_name, role")
        .eq("is_active", false)
        .order("created_at")
    : { data: [] };

  const { data: activity } = isAdmin
    ? await supabase
        .from("audit_logs")
        .select("id, action, table_name, record_id, created_at, actor:profiles(full_name)")
        .order("created_at", { ascending: false })
        .limit(20)
        .returns<
          { id: string; action: string; table_name: string; record_id: string | null; created_at: string; actor: { full_name: string } | null }[]
        >()
    : { data: [] };

  const AUTH_EVENT_LABEL: Record<string, string> = {
    login: "signed in",
    logout: "signed out",
    failed_login: "had a failed sign-in attempt",
    signup_attempt: "created an account",
    mfa_enabled: "enabled two-factor authentication",
    mfa_disabled: "disabled two-factor authentication",
  };

  const { data: authActivity } = isAdmin
    ? await supabase
        .from("auth_events")
        .select("id, event_type, email, ip, created_at, actor:profiles(full_name)")
        .order("created_at", { ascending: false })
        .limit(20)
        .returns<
          { id: string; event_type: string; email: string | null; ip: string | null; created_at: string; actor: { full_name: string } | null }[]
        >()
    : { data: [] };

  const { data: academicYearsRaw } = isAdmin
    ? await supabase
        .from("academic_years")
        .select("id, name, starts_on, ends_on, terms(id, academic_year_id, name, term_number, starts_on, ends_on, is_current)")
        .is("deleted_at", null)
        .order("starts_on", { ascending: false })
        .returns<AcademicYearSummary[]>()
    : { data: [] };

  const { data: gradingScales } = isAdmin
    ? await supabase
        .from("grading_scales")
        .select("scale_type, bands")
        .returns<{ scale_type: "kg_primary" | "jhs"; bands: GradingBand[] }[]>()
    : { data: [] };

  const kgPrimaryBands = gradingScales?.find((s) => s.scale_type === "kg_primary")?.bands ?? [];
  const jhsBands = gradingScales?.find((s) => s.scale_type === "jhs")?.bands ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Settings"
        description={profile?.schools?.name}
        actions={
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/settings/security">Security</Link>}
          />
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>School</CardTitle>
          <CardDescription>
            Share the join code with staff and parents so they can request to join
            your school, and the application link with prospective families.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {profile?.schools?.join_code && (
            <JoinCodeCard joinCode={profile.schools.join_code} />
          )}
          {applyUrl && <ApplyLinkCard url={applyUrl} />}
          <div className="text-sm text-muted-foreground">
            Plan: <span className="capitalize text-foreground">{profile?.schools?.subscription_plan}</span>
          </div>
        </CardContent>
      </Card>

      {isAdmin && profile?.school_id && (
        <OnlinePaymentsCard
          enabled={profile.schools?.online_payments_enabled ?? false}
          paystackSubaccountCode={profile.schools?.paystack_subaccount_code ?? null}
          hubtelPosId={profile.schools?.hubtel_pos_id ?? null}
          platformHas={{ paystack: providerConfigured("paystack"), hubtel: providerConfigured("hubtel") }}
        />
      )}

      {isAdmin && profile?.school_id && (
        <BrandingCard
          schoolId={profile.school_id}
          currentLogoUrl={profile.schools?.logo_url ?? null}
          currentColor={profile.schools?.primary_color ?? "#146B47"}
          headKgPrimarySignatureUrl={profile.schools?.head_kg_primary_signature_url ?? null}
          headJhsSignatureUrl={profile.schools?.head_jhs_signature_url ?? null}
        />
      )}

      {isAdmin && (
        <SchoolProfileCard
          motto={profile?.schools?.motto ?? null}
          headKgPrimaryName={profile?.schools?.head_kg_primary_name ?? null}
          headKgPrimaryTitle={profile?.schools?.head_kg_primary_title ?? "Headteacher"}
          headJhsName={profile?.schools?.head_jhs_name ?? null}
          headJhsTitle={profile?.schools?.head_jhs_title ?? "Headmaster"}
          admissionNumberPrefix={profile?.schools?.admission_number_prefix ?? "STU-"}
        />
      )}

      {isAdmin && <AcademicTermsCard academicYears={academicYearsRaw ?? []} />}

      {isAdmin && <GradingScalesCard kgPrimaryBands={kgPrimaryBands} jhsBands={jhsBands} />}

      {isAdmin && <LoginAccountsCard />}

      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>Pending join requests</CardTitle>
            <CardDescription>
              Review who has requested to join using your school&apos;s code. Once
              approved, manage everyone from the{" "}
              <Link href="/staff" className="text-primary underline">
                Staff directory
              </Link>
              .
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PendingMembers members={pending ?? []} />
          </CardContent>
        </Card>
      )}

      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>Activity log</CardTitle>
            <CardDescription>
              A record of changes made in your school&apos;s workspace, captured
              automatically.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {activity && activity.length > 0 ? (
              <ul className="divide-y text-sm">
                {activity.map((entry) => (
                  <li key={entry.id} className="flex items-center justify-between py-2">
                    <span>
                      <span className="font-medium">{entry.actor?.full_name ?? "System"}</span>{" "}
                      <span className="text-muted-foreground">
                        {ACTION_VERB[entry.action] ?? entry.action.toLowerCase()}{" "}
                        {article(entry.table_name)} {entry.table_name.replace(/s$/, "")}
                      </span>
                    </span>
                    <span className="text-muted-foreground">
                      {new Date(entry.created_at).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No activity recorded yet.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>Recent sign-in activity</CardTitle>
            <CardDescription>
              Sign-ins, sign-outs, and failed attempts across your school&apos;s staff.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {authActivity && authActivity.length > 0 ? (
              <ul className="divide-y text-sm">
                {authActivity.map((entry) => (
                  <li key={entry.id} className="flex items-center justify-between py-2">
                    <span>
                      <span className="font-medium">
                        {entry.actor?.full_name ?? entry.email ?? "Unknown"}
                      </span>{" "}
                      <span className="text-muted-foreground">
                        {AUTH_EVENT_LABEL[entry.event_type] ?? entry.event_type}
                      </span>
                    </span>
                    <span className="text-muted-foreground">
                      {new Date(entry.created_at).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No sign-in activity recorded yet.
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
