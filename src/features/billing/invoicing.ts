import { createAdminClient } from "@/lib/supabase/admin";
import { computeTax, periodEndFor } from "./pricing";
import { logBillingEvent, notifySchoolAdmins } from "./notify";
import type { BillingCurrency, BillingCycle } from "@/types/database";

export interface LineItemInput {
  description: string;
  quantity?: number;
  unitAmount: number;
}

export interface CreateInvoiceParams {
  schoolId: string;
  subscriptionId: string;
  currency: BillingCurrency;
  lineItems: LineItemInput[];
  couponDiscount?: { couponId: string; amount: number };
  countryCode: string;
  isTaxExempt: boolean;
  periodStart?: Date;
  periodEnd?: Date;
  dueNow?: boolean;
}

// Builds subtotal -> coupon discount -> account credit -> tax -> total,
// applying account credit automatically (up to its balance) so a school
// never has to remember to redeem it. Returns the created invoice row.
export async function createInvoice(params: CreateInvoiceParams) {
  const admin = createAdminClient();

  const subtotal = params.lineItems.reduce(
    (sum, li) => sum + li.unitAmount * (li.quantity ?? 1),
    0,
  );

  let discountTotal = 0;
  const discountLines: LineItemInput[] = [];

  if (params.couponDiscount) {
    discountTotal += params.couponDiscount.amount;
    discountLines.push({ description: "Coupon discount", unitAmount: -params.couponDiscount.amount });
  }

  const { data: school } = await admin
    .from("schools")
    .select("account_credit_balance")
    .eq("id", params.schoolId)
    .single<{ account_credit_balance: number }>();

  const creditAvailable = school?.account_credit_balance ?? 0;
  const remainingAfterCoupon = Math.max(0, subtotal - discountTotal);
  const creditApplied = Math.min(creditAvailable, remainingAfterCoupon);

  if (creditApplied > 0) {
    discountTotal += creditApplied;
    discountLines.push({ description: "Account credit", unitAmount: -creditApplied });
    await admin
      .from("schools")
      .update({ account_credit_balance: creditAvailable - creditApplied })
      .eq("id", params.schoolId);
  }

  const taxableAmount = Math.max(0, subtotal - discountTotal);
  const tax = await computeTax(taxableAmount, params.countryCode, params.isTaxExempt);
  const total = Math.max(0, taxableAmount + tax.taxTotal);

  const { data: invoice, error } = await admin
    .from("invoices")
    .insert({
      school_id: params.schoolId,
      subscription_id: params.subscriptionId,
      currency: params.currency,
      status: total <= 0 ? "paid" : "open",
      subtotal,
      discount_total: discountTotal,
      tax_total: tax.taxTotal,
      total,
      amount_paid: total <= 0 ? total : 0,
      amount_due: total <= 0 ? 0 : total,
      billing_period_start: params.periodStart?.toISOString(),
      billing_period_end: params.periodEnd?.toISOString(),
      due_date: params.dueNow ? new Date().toISOString() : params.periodEnd?.toISOString(),
      paid_at: total <= 0 ? new Date().toISOString() : null,
      notes: tax.ratelabel ? `Tax: ${tax.ratelabel} (${tax.ratePercent}%)` : null,
    })
    .select("*")
    .single();

  if (error || !invoice) {
    throw new Error(error?.message ?? "Failed to create invoice");
  }

  const allLines = [...params.lineItems, ...discountLines];
  if (allLines.length > 0) {
    await admin.from("invoice_line_items").insert(
      allLines.map((li) => ({
        invoice_id: invoice.id,
        description: li.description,
        quantity: li.quantity ?? 1,
        unit_amount: li.unitAmount,
        amount: li.unitAmount * (li.quantity ?? 1),
      })),
    );
  }

  if (params.couponDiscount) {
    await admin.from("coupon_redemptions").insert({
      coupon_id: params.couponDiscount.couponId,
      school_id: params.schoolId,
      invoice_id: invoice.id,
      amount_discounted: params.couponDiscount.amount,
    });
    const { data: coupon } = await admin
      .from("coupons")
      .select("redemptions_count")
      .eq("id", params.couponDiscount.couponId)
      .single<{ redemptions_count: number }>();
    if (coupon) {
      await admin
        .from("coupons")
        .update({ redemptions_count: coupon.redemptions_count + 1 })
        .eq("id", params.couponDiscount.couponId);
    }
  }

  await logBillingEvent(params.schoolId, "invoice_created", { invoiceId: invoice.id, total });

  return invoice;
}

// Marks an invoice paid, activates the subscription for a full new period,
// applies any scheduled downgrade, and notifies admins. Called from both
// the manual-payment action and the payment webhooks — the single place
// where "money has arrived" becomes "access is granted".
export async function finalizePaidInvoice(invoiceId: string, paidAmount: number) {
  const admin = createAdminClient();

  const { data: invoice } = await admin
    .from("invoices")
    .select("id, school_id, subscription_id, currency, status")
    .eq("id", invoiceId)
    .single<{
      id: string;
      school_id: string;
      subscription_id: string | null;
      currency: BillingCurrency;
      status: string;
    }>();

  if (!invoice || invoice.status === "paid") {
    return; // idempotent: already finalized (e.g. duplicate webhook)
  }

  await admin
    .from("invoices")
    .update({
      status: "paid",
      amount_paid: paidAmount,
      amount_due: 0,
      paid_at: new Date().toISOString(),
    })
    .eq("id", invoiceId);

  if (invoice.subscription_id) {
    const { data: sub } = await admin
      .from("subscriptions")
      .select("id, billing_cycle, scheduled_plan_id, scheduled_billing_cycle")
      .eq("id", invoice.subscription_id)
      .single<{
        id: string;
        billing_cycle: BillingCycle;
        scheduled_plan_id: string | null;
        scheduled_billing_cycle: BillingCycle | null;
      }>();

    const cycle = sub?.scheduled_billing_cycle ?? sub?.billing_cycle ?? "monthly";
    const periodEnd = periodEndFor(cycle);

    await admin
      .from("subscriptions")
      .update({
        status: "active",
        current_period_start: new Date().toISOString(),
        current_period_end: periodEnd.toISOString(),
        trial_ends_at: null,
        grace_period_ends_at: null,
        cancel_at_period_end: false,
        canceled_at: null,
        paused_at: null,
        ...(sub?.scheduled_plan_id ? { plan_id: sub.scheduled_plan_id } : {}),
        ...(sub?.scheduled_billing_cycle
          ? { billing_cycle: sub.scheduled_billing_cycle }
          : {}),
        scheduled_plan_id: null,
        scheduled_billing_cycle: null,
      })
      .eq("id", invoice.subscription_id);
  }

  await grantReferralRewardIfFirstPayment(invoice.school_id);

  await logBillingEvent(invoice.school_id, "payment_succeeded", { invoiceId, paidAmount });
  await notifySchoolAdmins(invoice.school_id, {
    category: "billing",
    title: "Payment received",
    body: `Your payment of ${paidAmount} ${invoice.currency} was received. Your subscription is active.`,
  });
}

// Grants the referrer school account credit the first time a referred
// school's payment succeeds. Idempotent via the unique(referrer, referred)
// constraint on referral_rewards.
async function grantReferralRewardIfFirstPayment(schoolId: string) {
  const admin = createAdminClient();

  const { count: priorSuccesses } = await admin
    .from("payments")
    .select("id", { count: "exact", head: true })
    .eq("school_id", schoolId)
    .eq("status", "succeeded");

  if ((priorSuccesses ?? 0) > 1) return; // not the first payment

  const { data: school } = await admin
    .from("schools")
    .select("referred_by_school_id")
    .eq("id", schoolId)
    .single<{ referred_by_school_id: string | null }>();

  if (!school?.referred_by_school_id) return;

  const REWARD_AMOUNT = 100; // flat referral credit in the referrer's currency
  const { data: reward, error } = await admin
    .from("referral_rewards")
    .insert({
      referrer_school_id: school.referred_by_school_id,
      referred_school_id: schoolId,
      reward_type: "credit",
      reward_value: REWARD_AMOUNT,
      currency: "GHS",
      status: "granted",
      granted_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error || !reward) return; // already granted (unique constraint) — fine

  const { data: referrer } = await admin
    .from("schools")
    .select("account_credit_balance")
    .eq("id", school.referred_by_school_id)
    .single<{ account_credit_balance: number }>();

  await admin
    .from("schools")
    .update({ account_credit_balance: (referrer?.account_credit_balance ?? 0) + REWARD_AMOUNT })
    .eq("id", school.referred_by_school_id);

  await notifySchoolAdmins(school.referred_by_school_id, {
    category: "billing",
    title: "Referral reward earned",
    body: `A school you referred just completed their first payment — ${REWARD_AMOUNT} GHS in account credit has been added to your account.`,
  });
}
