"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ADMIN_ROLES } from "@/lib/roles";
import type { BillingCurrency, BillingCycle, PlanCode, Role } from "@/types/database";
import { computeProration, findPrice, getActivePlans, periodEndFor } from "./pricing";
import { createInvoice, finalizePaidInvoice } from "./invoicing";
import { logBillingEvent, notifySchoolAdmins } from "./notify";
import { getProvider } from "./providers/registry";
import {
  billingProfileSchema,
  checkoutSchema,
  manualPaymentSchema,
} from "./validations";

export interface ActionState {
  error?: string;
}

async function requireSchoolAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in" } as const;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, school_id")
    .eq("id", user.id)
    .single<{ role: Role; school_id: string | null }>();

  if (!profile?.school_id || !ADMIN_ROLES.includes(profile.role)) {
    return { error: "Only administrators can manage billing" } as const;
  }
  return { schoolId: profile.school_id, userId: user.id } as const;
}

export interface CheckoutResult {
  error?: string;
  invoiceId?: string;
  redirectUrl?: string;
  instructions?: string;
}

// The main "start paying" flow: prices the chosen plan/cycle, applies a
// coupon if given, prorates against the current subscription if one is
// already active, creates the invoice, then hands off to the chosen
// provider to get a redirect URL (hosted checkout) or instructions
// (manual/Hubtel-direct). Nothing here marks the subscription active —
// that only happens in finalizePaidInvoice once money has actually moved.
export async function checkoutAction(input: {
  planCode: PlanCode;
  billingCycle: BillingCycle;
  providerCode: "manual" | "paystack" | "flutterwave" | "hubtel";
  couponCode?: string;
  payerEmail?: string;
  payerPhone?: string;
}): Promise<CheckoutResult> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const auth = await requireSchoolAdmin();
  if ("error" in auth) return { error: auth.error };

  const supabase = await createClient();

  const [{ data: subscription }, { data: billingProfile }, plans] = await Promise.all([
    supabase
      .from("subscriptions")
      .select("id, plan_id, billing_cycle, currency, status, current_period_end, billing_plans!subscriptions_plan_id_fkey(code)")
      .eq("school_id", auth.schoolId)
      .single<{
        id: string;
        plan_id: string;
        billing_cycle: BillingCycle;
        currency: string;
        status: string;
        current_period_end: string | null;
        billing_plans: { code: PlanCode } | null;
      }>(),
    supabase
      .from("school_billing_profiles")
      .select("country_code, is_tax_exempt, currency")
      .eq("school_id", auth.schoolId)
      .single<{ country_code: string; is_tax_exempt: boolean; currency: string }>(),
    getActivePlans(),
  ]);

  if (!subscription) return { error: "No subscription found for your school" };

  const currency = (billingProfile?.currency ?? subscription.currency) as
    | "GHS"
    | "USD"
    | "GBP"
    | "EUR";
  const newPlan = plans.find((p) => p.code === parsed.data.planCode);
  if (!newPlan) return { error: "Plan not found" };

  const newAmount = findPrice(newPlan, parsed.data.billingCycle, currency);
  if (newAmount == null) {
    return { error: `${newPlan.name} isn't available in ${currency} for that billing cycle yet` };
  }

  // Coupon (validated via the security-definer function so codes can't be
  // enumerated by listing the table).
  let couponDiscount: { couponId: string; amount: number } | undefined;
  if (parsed.data.couponCode) {
    const { data: coupon } = await supabase
      .rpc("validate_coupon", { p_code: parsed.data.couponCode, p_plan_id: newPlan.id })
      .maybeSingle<{ id: string; type: string; value: number; currency: string | null }>();

    if (!coupon) {
      return { error: "That coupon code is invalid or has expired" };
    }
    const amount =
      coupon.type === "percent"
        ? Math.round(newAmount * (coupon.value / 100) * 100) / 100
        : coupon.type === "fixed"
          ? Math.min(coupon.value, newAmount)
          : 0; // free_months handled as a full-price waiver below
    couponDiscount = { couponId: coupon.id, amount };

    if (coupon.type === "free_months") {
      // Free-months coupons waive the invoice entirely and just extend
      // the paid period — simpler and clearer than a partial discount.
      const admin = createAdminClient();
      const periodEnd = periodEndFor(parsed.data.billingCycle);
      periodEnd.setMonth(periodEnd.getMonth() + coupon.value);
      await admin
        .from("subscriptions")
        .update({
          plan_id: newPlan.id,
          billing_cycle: parsed.data.billingCycle,
          currency,
          status: "active",
          current_period_start: new Date().toISOString(),
          current_period_end: periodEnd.toISOString(),
          trial_ends_at: null,
          grace_period_ends_at: null,
        })
        .eq("id", subscription.id);
      await admin.from("coupon_redemptions").insert({
        coupon_id: coupon.id,
        school_id: auth.schoolId,
        amount_discounted: newAmount,
      });
      await logBillingEvent(auth.schoolId, "free_months_coupon_redeemed", {
        couponId: coupon.id,
        months: coupon.value,
      });
      revalidatePath("/billing");
      return {};
    }
  }

  const wasTrialingOrFresh = subscription.status === "trialing" || subscription.status === "canceled";
  const isPlanChange =
    !wasTrialingOrFresh && subscription.billing_plans?.code !== parsed.data.planCode;

  let lineItemAmount = newAmount;
  let description = `${newPlan.name} — ${parsed.data.billingCycle}`;

  if (isPlanChange && subscription.current_period_end) {
    const currentPlan = plans.find((p) => p.id === subscription.plan_id);
    const oldAmount = currentPlan
      ? (findPrice(currentPlan, subscription.billing_cycle, currency) ?? 0)
      : 0;
    const delta = computeProration({
      oldAmount,
      oldCycle: subscription.billing_cycle,
      newAmount,
      newCycle: parsed.data.billingCycle,
      currentPeriodEnd: new Date(subscription.current_period_end),
    });
    if (delta <= 0) {
      // Downgrade: schedule it for the next renewal instead of charging
      // now, and credit the difference to the account so the next
      // invoice is smaller.
      const admin = createAdminClient();
      await admin
        .from("subscriptions")
        .update({ scheduled_plan_id: newPlan.id, scheduled_billing_cycle: parsed.data.billingCycle })
        .eq("id", subscription.id);
      if (delta < 0) {
        const { data: school } = await admin
          .from("schools")
          .select("account_credit_balance")
          .eq("id", auth.schoolId)
          .single<{ account_credit_balance: number }>();
        await admin
          .from("schools")
          .update({ account_credit_balance: (school?.account_credit_balance ?? 0) + Math.abs(delta) })
          .eq("id", auth.schoolId);
      }
      await logBillingEvent(auth.schoolId, "downgrade_scheduled", {
        planCode: parsed.data.planCode,
        billingCycle: parsed.data.billingCycle,
      });
      revalidatePath("/billing");
      return {};
    }
    // Upgrade: charge the prorated true-up now.
    lineItemAmount = delta;
    description = `Upgrade to ${newPlan.name} (${parsed.data.billingCycle}) — prorated`;
  }

  const invoice = await createInvoice({
    schoolId: auth.schoolId,
    subscriptionId: subscription.id,
    currency,
    lineItems: [{ description, unitAmount: lineItemAmount }],
    couponDiscount,
    countryCode: billingProfile?.country_code ?? "GH",
    isTaxExempt: billingProfile?.is_tax_exempt ?? false,
    periodStart: new Date(),
    periodEnd: periodEndFor(parsed.data.billingCycle),
    dueNow: true,
  });

  // Free invoice (fully covered by coupon/credit) — activate immediately,
  // no payment provider round-trip needed.
  if (invoice.status === "paid") {
    const admin = createAdminClient();
    await admin
      .from("subscriptions")
      .update({
        plan_id: newPlan.id,
        billing_cycle: parsed.data.billingCycle,
        currency,
        status: "active",
        current_period_start: new Date().toISOString(),
        current_period_end: periodEndFor(parsed.data.billingCycle).toISOString(),
        trial_ends_at: null,
        grace_period_ends_at: null,
      })
      .eq("id", subscription.id);
    revalidatePath("/billing");
    return { invoiceId: invoice.id };
  }

  const provider = getProvider(parsed.data.providerCode);
  if (!provider.isConfigured()) {
    return {
      error: `${parsed.data.providerCode} isn't configured yet. An administrator needs to add its API keys, or choose Bank Transfer / Manual for now.`,
    };
  }

  const reference = `gaffer_${invoice.id}`;
  const headersList = await import("next/headers").then((m) => m.headers());
  const host = headersList.get("host") ?? "localhost:3000";
  const protocol = host.startsWith("localhost") ? "http" : "https";

  try {
    const result = await provider.initiate({
      invoiceId: invoice.id,
      amount: invoice.total,
      currency,
      reference,
      payerEmail: parsed.data.payerEmail,
      payerName: undefined,
      callbackUrl: `${protocol}://${host}/billing/callback?invoiceId=${invoice.id}`,
    });

    const admin = createAdminClient();
    await admin.from("payments").insert({
      school_id: auth.schoolId,
      invoice_id: invoice.id,
      provider: parsed.data.providerCode,
      provider_reference: result.providerReference,
      status: "pending",
      method: parsed.data.providerCode === "manual" ? "bank_transfer" : undefined,
      amount: invoice.total,
      currency,
      payer_email: parsed.data.payerEmail,
      payer_phone: parsed.data.payerPhone,
    });

    // Also update the plan/cycle now (the subscription's *state* changes
    // right away; *access* only unlocks once finalizePaidInvoice runs).
    await admin
      .from("subscriptions")
      .update({ plan_id: newPlan.id, billing_cycle: parsed.data.billingCycle, currency })
      .eq("id", subscription.id);

    revalidatePath("/billing");
    return { invoiceId: invoice.id, redirectUrl: result.redirectUrl, instructions: result.instructions };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Could not start the payment" };
  }
}

// Pays an invoice that already exists (typically a renewal invoice the
// cron sweep created) rather than creating a new one — used by the
// invoices table's "Pay now" action.
export async function payExistingInvoiceAction(input: {
  invoiceId: string;
  providerCode: "manual" | "paystack" | "flutterwave" | "hubtel";
  payerEmail?: string;
  payerPhone?: string;
}): Promise<CheckoutResult> {
  const auth = await requireSchoolAdmin();
  if ("error" in auth) return { error: auth.error };

  const supabase = await createClient();
  const { data: invoice } = await supabase
    .from("invoices")
    .select("id, school_id, total, currency, status")
    .eq("id", input.invoiceId)
    .single<{ id: string; school_id: string; total: number; currency: BillingCurrency; status: string }>();

  if (!invoice || invoice.school_id !== auth.schoolId) {
    return { error: "Invoice not found" };
  }
  if (invoice.status === "paid") {
    return { error: "This invoice is already paid" };
  }

  const provider = getProvider(input.providerCode);
  if (!provider.isConfigured()) {
    return {
      error: `${input.providerCode} isn't configured yet. Choose Bank Transfer / Manual for now.`,
    };
  }

  const reference = `gaffer_${invoice.id}_${Date.now()}`;
  const headersList = await import("next/headers").then((m) => m.headers());
  const host = headersList.get("host") ?? "localhost:3000";
  const protocol = host.startsWith("localhost") ? "http" : "https";

  try {
    const result = await provider.initiate({
      invoiceId: invoice.id,
      amount: invoice.total,
      currency: invoice.currency,
      reference,
      payerEmail: input.payerEmail,
      callbackUrl: `${protocol}://${host}/billing/callback?invoiceId=${invoice.id}`,
    });

    const admin = createAdminClient();
    await admin.from("payments").insert({
      school_id: auth.schoolId,
      invoice_id: invoice.id,
      provider: input.providerCode,
      provider_reference: result.providerReference,
      status: "pending",
      amount: invoice.total,
      currency: invoice.currency,
      payer_email: input.payerEmail,
      payer_phone: input.payerPhone,
    });

    return { invoiceId: invoice.id, redirectUrl: result.redirectUrl, instructions: result.instructions };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Could not start the payment" };
  }
}

export async function recordManualPaymentAction(input: {
  invoiceId: string;
  amount: number;
  method: "bank_transfer" | "manual" | "mobile_money" | "card" | "ussd" | "qr";
  reference?: string;
  notes?: string;
}): Promise<ActionState> {
  const parsed = manualPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const auth = await requireSchoolAdmin();
  if ("error" in auth) return { error: auth.error };

  const admin = createAdminClient();
  const { data: invoice } = await admin
    .from("invoices")
    .select("id, school_id, total, status")
    .eq("id", parsed.data.invoiceId)
    .single<{ id: string; school_id: string; total: number; status: string }>();

  if (!invoice || invoice.school_id !== auth.schoolId) {
    return { error: "Invoice not found" };
  }
  if (invoice.status === "paid") {
    return { error: "This invoice is already paid" };
  }

  const { error: paymentError } = await admin.from("payments").insert({
    school_id: auth.schoolId,
    invoice_id: invoice.id,
    provider: "manual",
    provider_reference: parsed.data.reference || `manual_${invoice.id}_${Date.now()}`,
    status: "succeeded",
    method: parsed.data.method,
    amount: parsed.data.amount,
    currency: "GHS",
    verified_at: new Date().toISOString(),
    raw_payload: parsed.data.notes ? { notes: parsed.data.notes } : null,
  });

  if (paymentError) {
    return { error: paymentError.message };
  }

  await finalizePaidInvoice(invoice.id, parsed.data.amount);

  revalidatePath("/billing");
  return {};
}

export async function cancelSubscriptionAction(): Promise<ActionState> {
  const auth = await requireSchoolAdmin();
  if ("error" in auth) return { error: auth.error };

  const admin = createAdminClient();
  const { error } = await admin
    .from("subscriptions")
    .update({ cancel_at_period_end: true })
    .eq("school_id", auth.schoolId);

  if (error) return { error: error.message };

  await logBillingEvent(auth.schoolId, "cancellation_scheduled", {});
  await notifySchoolAdmins(auth.schoolId, {
    category: "billing",
    title: "Cancellation scheduled",
    body: "Your subscription will end at the close of the current billing period. You can undo this any time before then.",
  });

  revalidatePath("/billing");
  return {};
}

export async function undoCancelSubscriptionAction(): Promise<ActionState> {
  const auth = await requireSchoolAdmin();
  if ("error" in auth) return { error: auth.error };

  const admin = createAdminClient();
  const { error } = await admin
    .from("subscriptions")
    .update({ cancel_at_period_end: false })
    .eq("school_id", auth.schoolId);

  if (error) return { error: error.message };
  revalidatePath("/billing");
  return {};
}

export async function pauseSubscriptionAction(): Promise<ActionState> {
  const auth = await requireSchoolAdmin();
  if ("error" in auth) return { error: auth.error };

  const admin = createAdminClient();
  const { error } = await admin
    .from("subscriptions")
    .update({ status: "paused", paused_at: new Date().toISOString() })
    .eq("school_id", auth.schoolId);

  if (error) return { error: error.message };

  await logBillingEvent(auth.schoolId, "subscription_paused", {});
  revalidatePath("/billing");
  return {};
}

export async function reactivatePausedSubscriptionAction(): Promise<ActionState> {
  const auth = await requireSchoolAdmin();
  if ("error" in auth) return { error: auth.error };

  const admin = createAdminClient();
  const { data: sub } = await admin
    .from("subscriptions")
    .select("id, current_period_end")
    .eq("school_id", auth.schoolId)
    .single<{ id: string; current_period_end: string | null }>();

  if (!sub) return { error: "No subscription found" };

  const stillWithinPaidPeriod =
    sub.current_period_end != null && new Date(sub.current_period_end) > new Date();

  const { error } = await admin
    .from("subscriptions")
    .update({
      status: stillWithinPaidPeriod ? "active" : "past_due",
      paused_at: null,
    })
    .eq("id", sub.id);

  if (error) return { error: error.message };

  await logBillingEvent(auth.schoolId, "subscription_reactivated", {});
  revalidatePath("/billing");
  return {};
}

export interface CouponPreview {
  error?: string;
  valid?: boolean;
  type?: string;
  value?: number;
}

export async function previewCouponAction(code: string, planCode: PlanCode): Promise<CouponPreview> {
  const auth = await requireSchoolAdmin();
  if ("error" in auth) return { error: auth.error };

  const supabase = await createClient();
  const plans = await getActivePlans();
  const plan = plans.find((p) => p.code === planCode);
  if (!plan) return { error: "Plan not found" };

  const { data: coupon } = await supabase
    .rpc("validate_coupon", { p_code: code, p_plan_id: plan.id })
    .maybeSingle<{ type: string; value: number }>();

  if (!coupon) return { error: "Invalid or expired coupon" };
  return { valid: true, type: coupon.type, value: coupon.value };
}

export async function updateBillingProfileAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = billingProfileSchema.safeParse({
    billingName: formData.get("billingName") || undefined,
    billingEmail: formData.get("billingEmail") || undefined,
    billingAddress: formData.get("billingAddress") || undefined,
    countryCode: formData.get("countryCode") || undefined,
    taxId: formData.get("taxId") || undefined,
    currency: formData.get("currency"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const auth = await requireSchoolAdmin();
  if ("error" in auth) return { error: auth.error };

  const supabase = await createClient();
  const { error } = await supabase.from("school_billing_profiles").upsert({
    school_id: auth.schoolId,
    billing_name: parsed.data.billingName || null,
    billing_email: parsed.data.billingEmail || null,
    billing_address: parsed.data.billingAddress || null,
    country_code: parsed.data.countryCode || "GH",
    tax_id: parsed.data.taxId || null,
    currency: parsed.data.currency,
  });

  if (error) return { error: error.message };

  revalidatePath("/billing");
  return {};
}
