import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/page-header";
import { JoinCodeCard } from "./join-code-card";
import { ApplyLinkCard } from "./apply-link-card";
import { BrandingCard } from "./branding-card";
import { PendingMembers } from "./pending-members";
import { ADMIN_ROLES } from "@/lib/roles";
import type { Role } from "@/types/database";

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
      "role, school_id, schools(name, slug, join_code, subscription_plan, logo_url, primary_color)",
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

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Settings" description={profile?.schools?.name} />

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
        <BrandingCard
          schoolId={profile.school_id}
          currentLogoUrl={profile.schools?.logo_url ?? null}
          currentColor={profile.schools?.primary_color ?? "#0F4C81"}
        />
      )}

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
    </div>
  );
}
