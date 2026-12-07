import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { periodEndFor } from "@/features/billing/pricing";
import { createInvoice } from "@/features/billing/invoicing";
import { logBillingEvent, notifySchoolAdmins } from "@/features/billing/notify";
import { getProvider } from "@/features/billing/providers/registry";
import { finalizePaidInvoice } from "@/features/billing/invoicing";
import type { BillingCycle, PaymentProviderCode } from "@/types/database";

// Bounded-concurrency map: processes `items` with at most `limit` in
// flight at once, instead of either fully serial (slow at scale) or a
// single unbounded Promise.all (which could open thousands of concurrent
// DB/provider connections once school count grows toward the tens of
// thousands).
async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

// Nothing in this Next.js app runs on a schedule by itself — this route
// does the actual work (trial reminders, renewals, dunning) but needs an
// external scheduler to call it. Point a daily cron at it, e.g. a
// vercel.json crons entry:
//   { "crons": [{ "path": "/api/cron/billing-sweep", "schedule": "0 6 * * *" }] }
// or any scheduler that can send `Authorization: Bearer $CRON_SECRET`.
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const results = {
    trialReminders: 0,
    renewalsProcessed: 0,
    cancellationsFinalized: 0,
  };

  // --- Trial reminders (day 3 / 5 / 6 / 7 of a 7-day trial) ---
  const { data: trialing } = await admin
    .from("subscriptions")
    .select("school_id, trial_ends_at")
    .eq("status", "trialing")
    .not("trial_ends_at", "is", null)
    .returns<{ school_id: string; trial_ends_at: string }[]>();

  const trialReminderFlags = await mapWithConcurrency(trialing ?? [], 10, async (sub) => {
    const daysRemaining = Math.ceil(
      (new Date(sub.trial_ends_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
    );

    let eventKey: string | null = null;
    let message: string | null = null;

    if (daysRemaining === 4) {
      eventKey = "trial_reminder_day3";
      message = "You're halfway through your trial.";
    } else if (daysRemaining === 2) {
      eventKey = "trial_reminder_day5";
      message = "Only 2 days remaining in your trial.";
    } else if (daysRemaining === 1) {
      eventKey = "trial_reminder_day6";
      message = "Your trial expires tomorrow.";
    } else if (daysRemaining <= 0) {
      eventKey = "trial_reminder_day7";
      message = "Your trial has expired. Choose a plan to keep using Gaffer.";
    }

    if (!eventKey || !message) return false;

    const { count: alreadySent } = await admin
      .from("billing_events")
      .select("id", { count: "exact", head: true })
      .eq("school_id", sub.school_id)
      .eq("event_type", eventKey);

    if ((alreadySent ?? 0) > 0) return false; // one reminder per milestone, ever

    await logBillingEvent(sub.school_id, eventKey, { daysRemaining });
    await notifySchoolAdmins(sub.school_id, {
      category: "trial",
      title: "Trial update",
      body: message,
    });
    return true;
  });
  results.trialReminders = trialReminderFlags.filter(Boolean).length;

  // --- Renewals: period ended, not scheduled to cancel ---
  const { data: dueForRenewal } = await admin
    .from("subscriptions")
    .select("id, school_id, plan_id, billing_cycle, currency, current_period_end, cancel_at_period_end, scheduled_plan_id, scheduled_billing_cycle")
    .eq("status", "active")
    .lt("current_period_end", new Date().toISOString())
    .returns<
      {
        id: string;
        school_id: string;
        plan_id: string;
        billing_cycle: BillingCycle;
        currency: "GHS" | "USD" | "GBP" | "EUR";
        current_period_end: string;
        cancel_at_period_end: boolean;
        scheduled_plan_id: string | null;
        scheduled_billing_cycle: BillingCycle | null;
      }[]
    >();

  const renewalOutcomes = await mapWithConcurrency(dueForRenewal ?? [], 10, async (sub) => {
    if (sub.cancel_at_period_end) {
      await admin
        .from("subscriptions")
        .update({ status: "canceled", canceled_at: new Date().toISOString() })
        .eq("id", sub.id);
      await logBillingEvent(sub.school_id, "subscription_canceled", {});
      await notifySchoolAdmins(sub.school_id, {
        category: "billing",
        title: "Subscription ended",
        body: "Your subscription has ended as scheduled. Resubscribe any time from Billing.",
      });
      return "canceled" as const;
    }

    const cycle = sub.scheduled_billing_cycle ?? sub.billing_cycle;
    const planId = sub.scheduled_plan_id ?? sub.plan_id;

    const { data: plan } = await admin
      .from("billing_plans")
      .select("name")
      .eq("id", planId)
      .single<{ name: string }>();
    const { data: price } = await admin
      .from("billing_plan_prices")
      .select("amount")
      .eq("plan_id", planId)
      .eq("billing_cycle", cycle)
      .eq("currency", sub.currency)
      .maybeSingle<{ amount: number }>();

    const { data: billingProfile } = await admin
      .from("school_billing_profiles")
      .select("country_code, is_tax_exempt")
      .eq("school_id", sub.school_id)
      .maybeSingle<{ country_code: string; is_tax_exempt: boolean }>();

    const invoice = await createInvoice({
      schoolId: sub.school_id,
      subscriptionId: sub.id,
      currency: sub.currency,
      lineItems: [{ description: `${plan?.name ?? "Subscription"} — ${cycle} renewal`, unitAmount: price?.amount ?? 0 }],
      countryCode: billingProfile?.country_code ?? "GH",
      isTaxExempt: billingProfile?.is_tax_exempt ?? false,
      periodStart: new Date(sub.current_period_end),
      periodEnd: periodEndFor(cycle, new Date(sub.current_period_end)),
      dueNow: true,
    });

    if (invoice.status === "paid") {
      // Fully covered by account credit — renew immediately, no payment needed.
      await admin
        .from("subscriptions")
        .update({
          plan_id: planId,
          billing_cycle: cycle,
          current_period_start: sub.current_period_end,
          current_period_end: periodEndFor(cycle, new Date(sub.current_period_end)).toISOString(),
          scheduled_plan_id: null,
          scheduled_billing_cycle: null,
        })
        .eq("id", sub.id);
    } else {
      // No stored payment method to auto-charge yet (the provider layer
      // doesn't hold tokenized cards/mandates) — mark past_due with a
      // grace period and ask the school to pay the renewal invoice.
      const graceEnd = new Date();
      graceEnd.setDate(graceEnd.getDate() + 7);
      await admin
        .from("subscriptions")
        .update({ status: "past_due", grace_period_ends_at: graceEnd.toISOString() })
        .eq("id", sub.id);
      await notifySchoolAdmins(sub.school_id, {
        category: "billing",
        title: "Renewal payment due",
        body: `Your renewal invoice ${invoice.invoice_number} for ${invoice.total} ${sub.currency} is ready. You have a 7-day grace period before premium features pause.`,
      });
    }

    return "renewed" as const;
  });
  results.cancellationsFinalized = renewalOutcomes.filter((o) => o === "canceled").length;
  results.renewalsProcessed = renewalOutcomes.filter((o) => o === "renewed").length;

  // --- Dunning: re-check pending gateway payments on past_due invoices in
  // case a webhook was missed (never auto-charges anything new). ---
  const { data: pendingPayments } = await admin
    .from("payments")
    .select("id, invoice_id, provider, provider_reference, amount")
    .eq("status", "pending")
    .neq("provider", "manual")
    .returns<
      { id: string; invoice_id: string | null; provider: PaymentProviderCode; provider_reference: string | null; amount: number }[]
    >();

  const dunningFlags = await mapWithConcurrency(pendingPayments ?? [], 10, async (payment) => {
    if (!payment.provider_reference) return false;
    const provider = getProvider(payment.provider);
    if (!provider.isConfigured()) return false;

    try {
      const result = await provider.verify(payment.provider_reference);

      if (result.success) {
        await admin
          .from("payments")
          .update({ status: "succeeded", verified_at: new Date().toISOString() })
          .eq("id", payment.id);
        if (payment.invoice_id) {
          await finalizePaidInvoice(payment.invoice_id, result.amount ?? payment.amount);
        }
      } else if (payment.invoice_id) {
        const { count: attempts } = await admin
          .from("dunning_attempts")
          .select("id", { count: "exact", head: true })
          .eq("invoice_id", payment.invoice_id);
        await admin.from("dunning_attempts").insert({
          invoice_id: payment.invoice_id,
          attempt_number: (attempts ?? 0) + 1,
          result: "retrying",
        });
      }
      return true;
    } catch {
      // Provider unreachable this run — leave it pending, try again next sweep.
      return false;
    }
  });
  const dunningChecked = dunningFlags.filter(Boolean).length;

  return NextResponse.json({ ok: true, ...results, dunningChecked });
}
