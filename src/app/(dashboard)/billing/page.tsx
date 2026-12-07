import { AlertTriangle } from "lucide-react";
import Link from "next/link";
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
import { getActivePlans } from "@/features/billing/pricing";
import { getAllProviders } from "@/features/billing/providers/registry";
import type {
  BillingCycle,
  BillingPaymentMethod,
  BillingPaymentStatus,
  InvoiceStatus,
  PaymentProviderCode,
  PlanCode,
  SubscriptionStatus,
} from "@/types/database";
import { BillingCheckout } from "./billing-checkout";
import { BillingProfileForm } from "./billing-profile-form";
import { CopyCodeButton } from "./copy-code-button";
import { PayInvoiceDialog } from "./invoice-row-actions";
import {
  CancelSubscriptionButton,
  PauseSubscriptionButton,
  ReactivateSubscriptionButton,
} from "./subscription-actions";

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

const INVOICE_VARIANT: Record<InvoiceStatus, "default" | "secondary" | "destructive" | "outline"> = {
  draft: "outline",
  open: "secondary",
  paid: "default",
  void: "outline",
  uncollectible: "destructive",
};

const PROVIDER_LABEL: Record<PaymentProviderCode, string> = {
  manual: "Bank Transfer / Manual",
  paystack: "Paystack",
  flutterwave: "Flutterwave",
  hubtel: "Hubtel",
};

const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

function daysUntil(dateISO: string) {
  return Math.max(0, Math.ceil((new Date(dateISO).getTime() - Date.now()) / 86_400_000));
}

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ locked?: string; suspended?: string }>;
}) {
  const { locked, suspended } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("school_id, schools(id, name)")
    .eq("id", user?.id ?? "")
    .single<{ school_id: string | null; schools: { id: string; name: string } | null }>();

  const schoolId = profile?.school_id ?? "";

  const [
    { data: subscription },
    { data: billingProfile },
    { data: invoices },
    { data: payments },
    { data: referralRewards },
    { data: school },
    plans,
  ] = await Promise.all([
    supabase
      .from("subscriptions")
      .select(
        "id, status, billing_cycle, currency, current_period_start, current_period_end, trial_ends_at, grace_period_ends_at, cancel_at_period_end, scheduled_plan_id, scheduled_billing_cycle, billing_plans!subscriptions_plan_id_fkey(code, name, student_limit)",
      )
      .eq("school_id", schoolId)
      .single<{
        id: string;
        status: SubscriptionStatus;
        billing_cycle: BillingCycle;
        currency: string;
        current_period_start: string;
        current_period_end: string | null;
        trial_ends_at: string | null;
        grace_period_ends_at: string | null;
        cancel_at_period_end: boolean;
        scheduled_plan_id: string | null;
        scheduled_billing_cycle: BillingCycle | null;
        billing_plans: { code: PlanCode; name: string; student_limit: number | null } | null;
      }>(),
    supabase
      .from("school_billing_profiles")
      .select("billing_name, billing_email, billing_address, country_code, tax_id, currency")
      .eq("school_id", schoolId)
      .maybeSingle(),
    supabase
      .from("invoices")
      .select("id, invoice_number, status, currency, total, amount_due, issued_at, due_date")
      .eq("school_id", schoolId)
      .order("issued_at", { ascending: false })
      .limit(20)
      .returns<
        {
          id: string;
          invoice_number: string;
          status: InvoiceStatus;
          currency: string;
          total: number;
          amount_due: number;
          issued_at: string;
          due_date: string | null;
        }[]
      >(),
    supabase
      .from("payments")
      .select("id, provider, method, status, amount, currency, created_at")
      .eq("school_id", schoolId)
      .order("created_at", { ascending: false })
      .limit(20)
      .returns<
        {
          id: string;
          provider: PaymentProviderCode;
          method: BillingPaymentMethod | null;
          status: BillingPaymentStatus;
          amount: number;
          currency: string;
          created_at: string;
        }[]
      >(),
    supabase
      .from("referral_rewards")
      .select("id, referred_school_id, reward_value, currency, status, granted_at")
      .eq("referrer_school_id", schoolId)
      .order("created_at", { ascending: false }),
    supabase
      .from("schools")
      .select("referral_code, account_credit_balance, platform_suspended_at, platform_suspension_reason")
      .eq("id", schoolId)
      .single<{
        referral_code: string;
        account_credit_balance: number;
        platform_suspended_at: string | null;
        platform_suspension_reason: string | null;
      }>(),
    getActivePlans(),
  ]);

  const providers = getAllProviders().map((p) => ({
    code: p.code,
    name: PROVIDER_LABEL[p.code],
    configured: p.isConfigured(),
  }));

  const currency = billingProfile?.currency ?? subscription?.currency ?? "GHS";
  const planOptions = plans.map((p) => ({
    code: p.code,
    name: p.name,
    description: p.description,
    studentLimit: p.student_limit,
    features: p.features,
    prices: Object.fromEntries(
      p.prices.filter((price) => price.currency === currency).map((price) => [price.billing_cycle, price.amount]),
    ) as Partial<Record<BillingCycle, number>>,
  }));

  const trialDaysLeft = subscription?.trial_ends_at ? daysUntil(subscription.trial_ends_at) : null;
  const openInvoice = invoices?.find((i) => i.status === "open");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Billing"
        description="Your subscription, invoices, payments, and account settings."
      />

      {suspended === "1" || school?.platform_suspended_at ? (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="flex items-start gap-3 pt-6">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
            <div>
              <p className="font-medium">This account has been suspended by Gaffer</p>
              <p className="text-sm text-muted-foreground">
                {school?.platform_suspension_reason ??
                  "Contact support for details on why access was suspended and how to restore it."}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : locked === "1" ? (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="flex items-start gap-3 pt-6">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
            <div>
              <p className="font-medium">Premium features are currently locked</p>
              <p className="text-sm text-muted-foreground">
                Your data is safe — nothing has been deleted. Choose a plan below or pay an
                outstanding invoice to restore full access immediately.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Current plan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {subscription ? (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-2xl font-semibold">{subscription.billing_plans?.name}</p>
                <Badge variant={STATUS_VARIANT[subscription.status]}>
                  {STATUS_LABEL[subscription.status]}
                </Badge>
                {subscription.cancel_at_period_end ? (
                  <Badge variant="outline">Cancels at period end</Badge>
                ) : null}
              </div>

              {subscription.status === "trialing" && trialDaysLeft != null ? (
                <div className="space-y-1.5">
                  <p className="text-sm text-muted-foreground">
                    {trialDaysLeft > 0
                      ? `${trialDaysLeft} day${trialDaysLeft === 1 ? "" : "s"} left in your trial.`
                      : "Your trial has ended."}
                  </p>
                  <div className="h-2 w-full max-w-sm overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${Math.min(100, ((7 - trialDaysLeft) / 7) * 100)}%` }}
                    />
                  </div>
                </div>
              ) : null}

              {subscription.status === "past_due" && subscription.grace_period_ends_at ? (
                <p className="text-sm text-destructive">
                  Payment is overdue. Premium features pause on{" "}
                  {new Date(subscription.grace_period_ends_at).toLocaleDateString()} unless the
                  outstanding invoice is paid.
                </p>
              ) : null}

              {subscription.current_period_end ? (
                <p className="text-sm text-muted-foreground">
                  Renews {new Date(subscription.current_period_end).toLocaleDateString()}
                </p>
              ) : null}

              {subscription.scheduled_plan_id ? (
                <p className="text-sm text-muted-foreground">
                  A plan change is scheduled to take effect at your next renewal.
                </p>
              ) : null}

              <div className="flex flex-wrap gap-2">
                {subscription.status === "paused" ? (
                  <ReactivateSubscriptionButton />
                ) : subscription.status === "active" || subscription.status === "past_due" ? (
                  <>
                    <PauseSubscriptionButton />
                    <CancelSubscriptionButton cancelAtPeriodEnd={subscription.cancel_at_period_end} />
                  </>
                ) : null}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">No subscription found.</p>
          )}
        </CardContent>
      </Card>

      {openInvoice ? (
        <Card className="border-amber-500/40 bg-amber-500/5">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6">
            <div>
              <p className="font-medium">
                Invoice {openInvoice.invoice_number} — {fmt.format(openInvoice.amount_due)}{" "}
                {openInvoice.currency} due
              </p>
              <p className="text-sm text-muted-foreground">
                {openInvoice.due_date
                  ? `Due ${new Date(openInvoice.due_date).toLocaleDateString()}`
                  : "Due now"}
              </p>
            </div>
            <PayInvoiceDialog invoiceId={openInvoice.id} total={openInvoice.total} providers={providers} />
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Plans</CardTitle>
        </CardHeader>
        <CardContent>
          <BillingCheckout
            plans={planOptions}
            currency={currency}
            currentPlanCode={subscription?.billing_plans?.code ?? null}
            providers={providers}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Invoices</CardTitle>
        </CardHeader>
        <CardContent>
          {invoices && invoices.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-28" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-medium">
                      <Link href={`/billing/invoices/${inv.id}`} className="hover:underline">
                        {inv.invoice_number}
                      </Link>
                    </TableCell>
                    <TableCell>{new Date(inv.issued_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      {fmt.format(inv.total)} {inv.currency}
                    </TableCell>
                    <TableCell>
                      <Badge variant={INVOICE_VARIANT[inv.status]} className="capitalize">
                        {inv.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {inv.status === "open" ? (
                        <PayInvoiceDialog invoiceId={inv.id} total={inv.total} providers={providers} />
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">No invoices yet.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payment history</CardTitle>
        </CardHeader>
        <CardContent>
          {payments && payments.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{new Date(p.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>{PROVIDER_LABEL[p.provider]}</TableCell>
                    <TableCell>
                      {fmt.format(p.amount)} {p.currency}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          p.status === "succeeded"
                            ? "default"
                            : p.status === "failed"
                              ? "destructive"
                              : "outline"
                        }
                        className="capitalize"
                      >
                        {p.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">No payments yet.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Referrals</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Share your code with other schools. When a school you refer makes their first
            payment, you earn account credit automatically — applied to your next invoice.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <code className="rounded-lg border bg-muted/40 px-3 py-1.5 text-sm font-medium">
              {school?.referral_code}
            </code>
            <CopyCodeButton text={school?.referral_code ?? ""} label="Referral code" />
            <Badge variant="secondary">
              Account credit: {fmt.format(school?.account_credit_balance ?? 0)}
            </Badge>
          </div>
          {referralRewards && referralRewards.length > 0 ? (
            <p className="text-sm text-muted-foreground">
              {referralRewards.length} referral reward(s) earned to date.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Company billing details</CardTitle>
        </CardHeader>
        <CardContent>
          <BillingProfileForm
            defaultValues={{
              billingName: billingProfile?.billing_name ?? null,
              billingEmail: billingProfile?.billing_email ?? null,
              billingAddress: billingProfile?.billing_address ?? null,
              countryCode: billingProfile?.country_code ?? "GH",
              taxId: billingProfile?.tax_id ?? null,
              currency: billingProfile?.currency ?? "GHS",
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
