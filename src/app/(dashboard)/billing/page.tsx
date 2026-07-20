import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/page-header";
import type { SubscriptionPlan, SubscriptionStatus } from "@/types/database";

const STATUS_LABEL: Record<SubscriptionStatus, string> = {
  trialing: "Trial",
  active: "Active",
  past_due: "Past due",
  canceled: "Canceled",
};

const STATUS_VARIANT: Record<
  SubscriptionStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  trialing: "secondary",
  active: "default",
  past_due: "destructive",
  canceled: "outline",
};

function daysUntil(dateISO: string) {
  return Math.max(0, Math.ceil((new Date(dateISO).getTime() - Date.now()) / 86_400_000));
}

export default async function BillingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("schools(name, subscription_plan, subscription_status, trial_ends_at)")
    .eq("id", user?.id ?? "")
    .single<{
      schools: {
        name: string;
        subscription_plan: SubscriptionPlan;
        subscription_status: SubscriptionStatus;
        trial_ends_at: string | null;
      } | null;
    }>();

  const school = profile?.schools;
  const trialDaysLeft = school?.trial_ends_at ? daysUntil(school.trial_ends_at) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Billing" description="Your school's plan and subscription." />

      <Card>
        <CardHeader>
          <CardTitle>Current plan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {school ? (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-2xl font-semibold capitalize">
                  {school.subscription_plan}
                </p>
                <Badge variant={STATUS_VARIANT[school.subscription_status]}>
                  {STATUS_LABEL[school.subscription_status]}
                </Badge>
              </div>
              {school.subscription_status === "trialing" && trialDaysLeft != null ? (
                <p className="text-sm text-muted-foreground">
                  {trialDaysLeft > 0
                    ? `${trialDaysLeft} day${trialDaysLeft === 1 ? "" : "s"} left in your trial.`
                    : "Your trial has ended."}
                </p>
              ) : null}
              <p className="text-sm text-muted-foreground">
                Online payment and plan changes are coming soon. To upgrade, change
                plans, or ask about invoicing, contact our team and we&apos;ll sort it
                out the same day.
              </p>
              <Button
                variant="outline"
                render={<a href="mailto:billing@gaffer.app?subject=Plan change request" />}
              >
                Contact billing
              </Button>
            </>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Could not load your school&apos;s subscription.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
