import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";
import { CYCLE_DAYS } from "@/features/billing/pricing";
import type { BillingCycle, PaymentProviderCode, SubscriptionStatus } from "@/types/database";

const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

function fmtByCurrency(byCurrency: Record<string, number>) {
  const entries = Object.entries(byCurrency).filter(([, v]) => v !== 0);
  if (entries.length === 0) return "0";
  return entries.map(([currency, amount]) => `${fmt.format(amount)} ${currency}`).join(" · ");
}

export default async function SuperAdminDashboardPage() {
  const supabase = await createClient();

  const [
    { data: schools },
    { data: subscriptions },
    { data: plans },
    { data: prices },
    { data: payments },
    { data: invoices },
    { data: billingProfiles },
  ] = await Promise.all([
    supabase.from("schools").select("id, name, created_at").returns<
      { id: string; name: string; created_at: string }[]
    >(),
    supabase
      .from("subscriptions")
      .select("school_id, plan_id, billing_cycle, currency, status, created_at, canceled_at")
      .returns<
        {
          school_id: string;
          plan_id: string;
          billing_cycle: BillingCycle;
          currency: string;
          status: SubscriptionStatus;
          created_at: string;
          canceled_at: string | null;
        }[]
      >(),
    supabase.from("billing_plans").select("id, code, name").returns<{ id: string; code: string; name: string }[]>(),
    supabase
      .from("billing_plan_prices")
      .select("plan_id, billing_cycle, currency, amount")
      .returns<{ plan_id: string; billing_cycle: BillingCycle; currency: string; amount: number }[]>(),
    supabase
      .from("payments")
      .select("school_id, provider, status, amount, currency, created_at, invoice_id")
      .returns<
        {
          school_id: string;
          provider: PaymentProviderCode;
          status: string;
          amount: number;
          currency: string;
          created_at: string;
          invoice_id: string | null;
        }[]
      >(),
    supabase
      .from("invoices")
      .select("id, subscription_id, status, amount_due, currency")
      .returns<{ id: string; subscription_id: string | null; status: string; amount_due: number; currency: string }[]>(),
    supabase
      .from("school_billing_profiles")
      .select("school_id, country_code")
      .returns<{ school_id: string; country_code: string }[]>(),
  ]);

  const planById = new Map((plans ?? []).map((p) => [p.id, p]));
  const priceByKey = new Map(
    (prices ?? []).map((p) => [`${p.plan_id}:${p.billing_cycle}:${p.currency}`, p.amount]),
  );
  const countryBySchool = new Map((billingProfiles ?? []).map((b) => [b.school_id, b.country_code]));
  const schoolNameById = new Map((schools ?? []).map((s) => [s.id, s.name]));
  const subByPlanCode = (schoolId: string) => {
    const sub = (subscriptions ?? []).find((s) => s.school_id === schoolId);
    return sub ? planById.get(sub.plan_id)?.code : undefined;
  };

  const succeeded = (payments ?? []).filter((p) => p.status === "succeeded");
  const failedCount = (payments ?? []).filter((p) => p.status === "failed").length;

  const sumByCurrency = (rows: { amount: number; currency: string }[]) => {
    const acc: Record<string, number> = {};
    for (const r of rows) acc[r.currency] = (acc[r.currency] ?? 0) + r.amount;
    return acc;
  };

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const monthStart = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);

  const totalRevenue = sumByCurrency(succeeded);
  const todayRevenue = sumByCurrency(succeeded.filter((p) => new Date(p.created_at) >= todayStart));
  const monthRevenue = sumByCurrency(succeeded.filter((p) => new Date(p.created_at) >= monthStart));

  // MRR: normalize every active/past_due subscription's price to a
  // 30-day rate and sum by currency; ARR is simply MRR × 12.
  const mrrByCurrency: Record<string, number> = {};
  for (const sub of subscriptions ?? []) {
    if (sub.status !== "active" && sub.status !== "past_due") continue;
    const amount = priceByKey.get(`${sub.plan_id}:${sub.billing_cycle}:${sub.currency}`) ?? 0;
    const monthly = (amount / CYCLE_DAYS[sub.billing_cycle]) * 30;
    mrrByCurrency[sub.currency] = (mrrByCurrency[sub.currency] ?? 0) + monthly;
  }
  const arrByCurrency = Object.fromEntries(
    Object.entries(mrrByCurrency).map(([c, v]) => [c, v * 12]),
  );

  const trialCount = (subscriptions ?? []).filter((s) => s.status === "trialing").length;
  const payingCount = (subscriptions ?? []).filter((s) => s.status === "active" || s.status === "past_due").length;
  const canceledCount = (subscriptions ?? []).filter((s) => s.status === "canceled").length;

  const outstandingInvoices = (invoices ?? []).filter((i) => i.status === "open");
  const outstandingTotal = sumByCurrency(
    outstandingInvoices.map((i) => ({ amount: i.amount_due, currency: i.currency })),
  );

  const schoolsWithPayment = new Set(succeeded.map((p) => p.school_id));
  const totalSchools = schools?.length ?? 0;
  const conversionRate = totalSchools > 0 ? Math.round((schoolsWithPayment.size / totalSchools) * 100) : 0;

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recentlyCanceled = (subscriptions ?? []).filter(
    (s) => s.status === "canceled" && s.canceled_at && new Date(s.canceled_at) >= thirtyDaysAgo,
  ).length;
  const churnBase = payingCount + canceledCount || 1;
  const churnRate = Math.round((recentlyCanceled / churnBase) * 100);

  // Revenue by plan
  const revenueByPlan = new Map<string, number>();
  for (const p of succeeded) {
    const code = subByPlanCode(p.school_id) ?? "unknown";
    revenueByPlan.set(code, (revenueByPlan.get(code) ?? 0) + p.amount);
  }

  // Revenue by country
  const revenueByCountry = new Map<string, number>();
  for (const p of succeeded) {
    const country = countryBySchool.get(p.school_id) ?? "Unknown";
    revenueByCountry.set(country, (revenueByCountry.get(country) ?? 0) + p.amount);
  }

  // Payment method breakdown
  const revenueByProvider = new Map<string, number>();
  for (const p of succeeded) {
    revenueByProvider.set(p.provider, (revenueByProvider.get(p.provider) ?? 0) + p.amount);
  }

  // Top customers
  const totalBySchool = new Map<string, number>();
  for (const p of succeeded) {
    totalBySchool.set(p.school_id, (totalBySchool.get(p.school_id) ?? 0) + p.amount);
  }
  const topCustomers = [...totalBySchool.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  // Last 6 months revenue trend
  const monthlyTrend: { label: string; total: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const start = new Date(todayStart.getFullYear(), todayStart.getMonth() - i, 1);
    const end = new Date(todayStart.getFullYear(), todayStart.getMonth() - i + 1, 1);
    const total = succeeded
      .filter((p) => new Date(p.created_at) >= start && new Date(p.created_at) < end)
      .reduce((sum, p) => sum + p.amount, 0);
    monthlyTrend.push({ label: start.toLocaleDateString("en-US", { month: "short", year: "2-digit" }), total });
  }
  const maxTrend = Math.max(1, ...monthlyTrend.map((m) => m.total));

  const stats = [
    { label: "Total revenue", value: fmtByCurrency(totalRevenue) },
    { label: "Today's revenue", value: fmtByCurrency(todayRevenue) },
    { label: "This month", value: fmtByCurrency(monthRevenue) },
    { label: "MRR", value: fmtByCurrency(mrrByCurrency) },
    { label: "ARR", value: fmtByCurrency(arrByCurrency) },
    { label: "Trial schools", value: String(trialCount) },
    { label: "Paying schools", value: String(payingCount) },
    { label: "Canceled", value: String(canceledCount) },
    { label: "Failed payments", value: String(failedCount) },
    { label: "Outstanding invoices", value: `${outstandingInvoices.length} (${fmtByCurrency(outstandingTotal)})` },
    { label: "Trial → paid conversion", value: `${conversionRate}%` },
    { label: "Churn (30d, approx.)", value: `${churnRate}%` },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Financial Dashboard"
        description={`Across ${totalSchools} schools.`}
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="pt-6">
              <p className="text-xl font-semibold">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Revenue trend (last 6 months)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {monthlyTrend.map((m) => (
            <div key={m.label} className="flex items-center gap-3">
              <span className="w-14 shrink-0 text-xs text-muted-foreground">{m.label}</span>
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${(m.total / maxTrend) * 100}%` }}
                />
              </div>
              <span className="w-24 shrink-0 text-right text-xs text-muted-foreground">
                {fmt.format(m.total)}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Revenue by plan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {[...revenueByPlan.entries()].map(([code, amount]) => (
              <div key={code} className="flex items-center justify-between text-sm">
                <Badge variant="secondary" className="capitalize">
                  {code}
                </Badge>
                <span>{fmt.format(amount)}</span>
              </div>
            ))}
            {revenueByPlan.size === 0 ? (
              <p className="text-sm text-muted-foreground">No revenue yet.</p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Revenue by country</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {[...revenueByCountry.entries()].map(([country, amount]) => (
              <div key={country} className="flex items-center justify-between text-sm">
                <span>{country}</span>
                <span>{fmt.format(amount)}</span>
              </div>
            ))}
            {revenueByCountry.size === 0 ? (
              <p className="text-sm text-muted-foreground">No revenue yet.</p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment method breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {[...revenueByProvider.entries()].map(([provider, amount]) => (
              <div key={provider} className="flex items-center justify-between text-sm">
                <span className="capitalize">{provider}</span>
                <span>{fmt.format(amount)}</span>
              </div>
            ))}
            {revenueByProvider.size === 0 ? (
              <p className="text-sm text-muted-foreground">No revenue yet.</p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Top schools by revenue</CardTitle>
        </CardHeader>
        <CardContent>
          {topCustomers.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>School</TableHead>
                  <TableHead>Total paid</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topCustomers.map(([schoolId, amount]) => (
                  <TableRow key={schoolId}>
                    <TableCell className="font-medium">
                      {schoolNameById.get(schoolId) ?? schoolId}
                    </TableCell>
                    <TableCell>{fmt.format(amount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">No payments yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
