import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";

const PAGE_SIZE = 25;

const ACTION_VERB: Record<string, string> = {
  INSERT: "added",
  UPDATE: "updated",
  DELETE: "removed",
};

function article(tableName: string) {
  const singular = tableName.replace(/s$/, "");
  return /^[aeiou]/i.test(singular) ? "an" : "a";
}

interface SchoolAuditRow {
  id: string;
  action: string;
  table_name: string;
  created_at: string;
  actor: { full_name: string } | null;
  school: { name: string } | null;
}

interface PlatformAuditRow {
  id: string;
  action: string;
  table_name: string;
  created_at: string;
  actor: { full_name: string } | null;
}

interface AuthEventRow {
  id: string;
  event_type: string;
  email: string | null;
  ip: string | null;
  created_at: string;
  actor: { full_name: string } | null;
  school: { name: string } | null;
}

const AUTH_EVENT_LABEL: Record<string, string> = {
  login: "signed in",
  logout: "signed out",
  failed_login: "had a failed sign-in attempt",
  signup_attempt: "created an account",
  mfa_enabled: "enabled two-factor authentication",
  mfa_disabled: "disabled two-factor authentication",
  backup_codes_generated: "generated backup codes",
  backup_code_used: "used a backup code",
};

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{ spage?: string; ppage?: string; apage?: string }>;
}) {
  const { spage, ppage, apage } = await searchParams;
  const schoolPage = Math.max(1, Number(spage) || 1);
  const platformPage = Math.max(1, Number(ppage) || 1);
  const authPage = Math.max(1, Number(apage) || 1);
  const sFrom = (schoolPage - 1) * PAGE_SIZE;
  const pFrom = (platformPage - 1) * PAGE_SIZE;
  const aFrom = (authPage - 1) * PAGE_SIZE;

  const supabase = await createClient();
  const [
    { data: schoolLogs, count: schoolCount },
    { data: platformLogs, count: platformCount },
    { data: authEvents, count: authCount },
  ] = await Promise.all([
    supabase
      .from("audit_logs")
      .select("id, action, table_name, created_at, actor:profiles(full_name), school:schools(name)", {
        count: "exact",
      })
      .order("created_at", { ascending: false })
      .range(sFrom, sFrom + PAGE_SIZE - 1)
      .returns<SchoolAuditRow[]>(),
    supabase
      .from("platform_audit_logs")
      .select("id, action, table_name, created_at, actor:profiles(full_name)", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(pFrom, pFrom + PAGE_SIZE - 1)
      .returns<PlatformAuditRow[]>(),
    supabase
      .from("auth_events")
      .select("id, event_type, email, ip, created_at, actor:profiles(full_name), school:schools(name)", {
        count: "exact",
      })
      .order("created_at", { ascending: false })
      .range(aFrom, aFrom + PAGE_SIZE - 1)
      .returns<AuthEventRow[]>(),
  ]);

  const schoolTotalPages = Math.max(1, Math.ceil((schoolCount ?? 0) / PAGE_SIZE));
  const platformTotalPages = Math.max(1, Math.ceil((platformCount ?? 0) / PAGE_SIZE));
  const authTotalPages = Math.max(1, Math.ceil((authCount ?? 0) / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Log"
        description="Every record change across all schools, plus platform-catalog changes (plans, coupons, tax rates, providers)."
      />

      <Tabs defaultValue="school">
        <TabsList>
          <TabsTrigger value="school">School activity</TabsTrigger>
          <TabsTrigger value="platform">Platform catalog</TabsTrigger>
          <TabsTrigger value="auth">Auth events</TabsTrigger>
        </TabsList>

        <TabsContent value="school" className="pt-4">
          <Card>
            <CardContent className="overflow-x-auto pt-6">
              {schoolLogs && schoolLogs.length > 0 ? (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>When</TableHead>
                        <TableHead>School</TableHead>
                        <TableHead>Event</TableHead>
                        <TableHead>Table</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {schoolLogs.map((entry) => (
                        <TableRow key={entry.id}>
                          <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                            {new Date(entry.created_at).toLocaleString()}
                          </TableCell>
                          <TableCell>{entry.school?.name ?? "—"}</TableCell>
                          <TableCell>
                            {entry.actor?.full_name ?? "System"}{" "}
                            {ACTION_VERB[entry.action] ?? entry.action.toLowerCase()} {article(entry.table_name)}{" "}
                            {entry.table_name.replace(/_/g, " ").replace(/s$/, "")}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">{entry.table_name}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {schoolTotalPages > 1 && (
                    <div className="mt-4 flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        Page {schoolPage} of {schoolTotalPages}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={schoolPage <= 1}
                          nativeButton={false}
                          render={<Link href={`/super-admin/audit?spage=${schoolPage - 1}&ppage=${platformPage}`}>Previous</Link>}
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={schoolPage >= schoolTotalPages}
                          nativeButton={false}
                          render={<Link href={`/super-admin/audit?spage=${schoolPage + 1}&ppage=${platformPage}`}>Next</Link>}
                        />
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">No activity recorded yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="platform" className="pt-4">
          <Card>
            <CardContent className="overflow-x-auto pt-6">
              {platformLogs && platformLogs.length > 0 ? (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>When</TableHead>
                        <TableHead>Event</TableHead>
                        <TableHead>Table</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {platformLogs.map((entry) => (
                        <TableRow key={entry.id}>
                          <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                            {new Date(entry.created_at).toLocaleString()}
                          </TableCell>
                          <TableCell>
                            {entry.actor?.full_name ?? "System"}{" "}
                            {ACTION_VERB[entry.action] ?? entry.action.toLowerCase()} {article(entry.table_name)}{" "}
                            {entry.table_name.replace(/_/g, " ").replace(/s$/, "")}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">{entry.table_name}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {platformTotalPages > 1 && (
                    <div className="mt-4 flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        Page {platformPage} of {platformTotalPages}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={platformPage <= 1}
                          nativeButton={false}
                          render={<Link href={`/super-admin/audit?spage=${schoolPage}&ppage=${platformPage - 1}`}>Previous</Link>}
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={platformPage >= platformTotalPages}
                          nativeButton={false}
                          render={<Link href={`/super-admin/audit?spage=${schoolPage}&ppage=${platformPage + 1}`}>Next</Link>}
                        />
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">No platform-catalog changes yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="auth" className="pt-4">
          <Card>
            <CardContent className="overflow-x-auto pt-6">
              {authEvents && authEvents.length > 0 ? (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>When</TableHead>
                        <TableHead>School</TableHead>
                        <TableHead>Who</TableHead>
                        <TableHead>Event</TableHead>
                        <TableHead>IP</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {authEvents.map((entry) => (
                        <TableRow key={entry.id}>
                          <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                            {new Date(entry.created_at).toLocaleString()}
                          </TableCell>
                          <TableCell>{entry.school?.name ?? "—"}</TableCell>
                          <TableCell>{entry.actor?.full_name ?? entry.email ?? "Unknown"}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {AUTH_EVENT_LABEL[entry.event_type] ?? entry.event_type}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">{entry.ip ?? "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {authTotalPages > 1 && (
                    <div className="mt-4 flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        Page {authPage} of {authTotalPages}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={authPage <= 1}
                          nativeButton={false}
                          render={
                            <Link href={`/super-admin/audit?spage=${schoolPage}&ppage=${platformPage}&apage=${authPage - 1}`}>
                              Previous
                            </Link>
                          }
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={authPage >= authTotalPages}
                          nativeButton={false}
                          render={
                            <Link href={`/super-admin/audit?spage=${schoolPage}&ppage=${platformPage}&apage=${authPage + 1}`}>
                              Next
                            </Link>
                          }
                        />
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">No authentication events yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
