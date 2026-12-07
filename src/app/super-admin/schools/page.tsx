import Link from "next/link";
import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";
import { getSchoolMetrics } from "@/features/super-admin/metrics";
import type { BillingCycle, PlanCode, Role, SubscriptionStatus } from "@/types/database";
import { SchoolFilters } from "./school-filters";
import { SchoolManageDialog } from "./school-manage-dialog";

const PAGE_SIZE = 20;

const STATUS_LABEL: Record<SubscriptionStatus, string> = {
  trialing: "Trial",
  active: "Active",
  past_due: "Payment due",
  canceled: "Canceled",
  paused: "Paused",
};

const STATUS_VARIANT: Record<SubscriptionStatus, "default" | "secondary" | "destructive" | "outline"> = {
  trialing: "secondary",
  active: "default",
  past_due: "destructive",
  canceled: "outline",
  paused: "outline",
};

const bytesFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
function formatBytes(bytes: number) {
  if (bytes === 0) return "0 MB";
  const mb = bytes / (1024 * 1024);
  if (mb < 1024) return `${bytesFmt.format(mb)} MB`;
  return `${bytesFmt.format(mb / 1024)} GB`;
}

function daysUntil(dateISO: string) {
  return Math.ceil((new Date(dateISO).getTime() - Date.now()) / 86_400_000);
}

export default async function SchoolsDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; plan?: string; status?: string; page?: string }>;
}) {
  const { q, plan, status, page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const offset = (page - 1) * PAGE_SIZE;

  const metrics = await getSchoolMetrics({ search: q, plan, status, limit: PAGE_SIZE, offset });
  const totalCount = metrics[0]?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const ids = metrics.map((m) => m.schoolId);

  const supabase = await createClient();
  const [
    { data: schools },
    { data: subscriptions },
    { data: billingPlans },
    { data: billingProfiles },
    { data: owners },
    { data: payments },
  ] = await Promise.all([
    supabase
      .from("schools")
      .select("id, name, slug, created_at, platform_suspended_at, platform_suspension_reason")
      .in("id", ids)
      .returns<
        {
          id: string;
          name: string;
          slug: string;
          created_at: string;
          platform_suspended_at: string | null;
          platform_suspension_reason: string | null;
        }[]
      >(),
    supabase
      .from("subscriptions")
      .select("school_id, status, trial_ends_at, plan_id, billing_cycle")
      .in("school_id", ids)
      .returns<
        {
          school_id: string;
          status: SubscriptionStatus;
          trial_ends_at: string | null;
          plan_id: string;
          billing_cycle: BillingCycle;
        }[]
      >(),
    supabase.from("billing_plans").select("id, code, name").returns<{ id: string; code: PlanCode; name: string }[]>(),
    supabase
      .from("school_billing_profiles")
      .select("school_id, country_code")
      .in("school_id", ids)
      .returns<{ school_id: string; country_code: string }[]>(),
    supabase
      .from("profiles")
      .select("id, school_id, full_name, email, is_active, role")
      .eq("role", "school_owner")
      .in("school_id", ids)
      .returns<{ id: string; school_id: string; full_name: string; email: string | null; is_active: boolean; role: Role }[]>(),
    supabase
      .from("payments")
      .select("school_id, amount, currency")
      .eq("status", "succeeded")
      .in("school_id", ids)
      .returns<{ school_id: string; amount: number; currency: string }[]>(),
  ]);

  const schoolById = new Map((schools ?? []).map((s) => [s.id, s]));
  const subBySchool = new Map((subscriptions ?? []).map((s) => [s.school_id, s]));
  const planById = new Map((billingPlans ?? []).map((p) => [p.id, p]));
  const countryBySchool = new Map((billingProfiles ?? []).map((b) => [b.school_id, b.country_code]));
  const ownerBySchool = new Map((owners ?? []).map((o) => [o.school_id, o]));
  const metricsBySchool = new Map(metrics.map((m) => [m.schoolId, m]));

  const revenueBySchool = new Map<string, Record<string, number>>();
  for (const p of payments ?? []) {
    const acc = revenueBySchool.get(p.school_id) ?? {};
    acc[p.currency] = (acc[p.currency] ?? 0) + p.amount;
    revenueBySchool.set(p.school_id, acc);
  }
  function revenueLabel(schoolId: string) {
    const acc = revenueBySchool.get(schoolId);
    if (!acc) return "—";
    return Object.entries(acc)
      .map(([c, v]) => `${Math.round(v).toLocaleString()} ${c}`)
      .join(" · ");
  }

  function pageHref(targetPage: number) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (plan) params.set("plan", plan);
    if (status) params.set("status", status);
    params.set("page", String(targetPage));
    return `/super-admin/schools?${params.toString()}`;
  }

  return (
    <div className="space-y-6">
      <PageHeader title="School Directory" description={`${totalCount} schools`} />

      <div className="flex flex-wrap gap-2">
        <form className="relative min-w-48 flex-1" action="/super-admin/schools">
          {plan && <input type="hidden" name="plan" value={plan} />}
          {status && <input type="hidden" name="status" value={status} />}
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder="Search by school name..." className="pl-8" />
        </form>
        <SchoolFilters plan={plan} status={status} />
      </div>

      <Card>
        <CardContent className="overflow-x-auto pt-6">
          {ids.length > 0 ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>School</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Students</TableHead>
                    <TableHead>Teachers</TableHead>
                    <TableHead>Storage</TableHead>
                    <TableHead>Trial</TableHead>
                    <TableHead>Last active</TableHead>
                    <TableHead>Revenue</TableHead>
                    <TableHead>Registered</TableHead>
                    <TableHead className="w-24" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ids.map((id) => {
                    const school = schoolById.get(id);
                    const sub = subBySchool.get(id);
                    const planRow = sub ? planById.get(sub.plan_id) : undefined;
                    const owner = ownerBySchool.get(id);
                    const m = metricsBySchool.get(id);
                    const isSuspended = Boolean(school?.platform_suspended_at);
                    const trialDays = sub?.trial_ends_at ? daysUntil(sub.trial_ends_at) : null;

                    return (
                      <TableRow key={id}>
                        <TableCell className="font-medium">
                          {school?.name ?? id}
                          <p className="text-xs font-normal text-muted-foreground">{school?.slug}</p>
                        </TableCell>
                        <TableCell>
                          {owner ? (
                            <>
                              {owner.full_name}
                              <p className="text-xs text-muted-foreground">{owner.email}</p>
                            </>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell>{countryBySchool.get(id) ?? "—"}</TableCell>
                        <TableCell className="capitalize">{planRow?.code ?? "—"}</TableCell>
                        <TableCell>
                          {isSuspended ? (
                            <Badge variant="destructive">Suspended</Badge>
                          ) : sub ? (
                            <Badge variant={STATUS_VARIANT[sub.status]}>{STATUS_LABEL[sub.status]}</Badge>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell>{m?.studentCount ?? 0}</TableCell>
                        <TableCell>{m?.teacherCount ?? 0}</TableCell>
                        <TableCell>{formatBytes(m?.storageBytes ?? 0)}</TableCell>
                        <TableCell>
                          {sub?.status === "trialing" && trialDays != null
                            ? trialDays > 0
                              ? `${trialDays}d left`
                              : "Expired"
                            : "—"}
                        </TableCell>
                        <TableCell>
                          {m?.lastActivityAt ? new Date(m.lastActivityAt).toLocaleDateString() : "Never"}
                        </TableCell>
                        <TableCell>{revenueLabel(id)}</TableCell>
                        <TableCell>
                          {school ? new Date(school.created_at).toLocaleDateString() : "—"}
                        </TableCell>
                        <TableCell>
                          <SchoolManageDialog
                            schoolId={id}
                            schoolName={school?.name ?? id}
                            isSuspended={isSuspended}
                            subscriptionStatus={sub?.status ?? null}
                            planCode={planRow?.code ?? null}
                            billingCycle={sub?.billing_cycle ?? null}
                            ownerProfileId={owner?.id ?? null}
                            ownerLocked={owner ? !owner.is_active : false}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              {totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    Page {page} of {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      nativeButton={false}
                      render={<Link href={pageHref(page - 1)}>Previous</Link>}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages}
                      nativeButton={false}
                      render={<Link href={pageHref(page + 1)}>Next</Link>}
                    />
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              {q || plan || status ? "No schools match your search." : "No schools registered yet."}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
