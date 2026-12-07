"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { CouponType, PaymentProviderCode } from "@/types/database";
import { requireSuperAdmin } from "./auth";
import { couponSchema, planPriceSchema, taxRateSchema, updatePlanSchema } from "./validations";

export interface ActionState {
  error?: string;
}

// billing_plans/billing_plan_prices/coupons/tax_rates/payment_providers all
// have an is_super_admin()-gated `for all` RLS policy already (0026), so a
// verified super_admin's own session can write them directly — no
// service-role client needed here, unlike the school/subscription actions.

export async function updatePlanAction(input: unknown): Promise<ActionState> {
  const parsed = updatePlanSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const auth = await requireSuperAdmin();
  if ("error" in auth) return { error: auth.error };

  const supabase = await createClient();
  const { error } = await supabase
    .from("billing_plans")
    .update({
      name: parsed.data.name,
      description: parsed.data.description || null,
      student_limit: parsed.data.studentLimit ?? null,
      is_active: parsed.data.isActive,
      sort_order: parsed.data.sortOrder,
    })
    .eq("id", parsed.data.planId);

  if (error) return { error: error.message };
  revalidatePath("/super-admin/billing-config");
  return {};
}

export async function createPlanPriceAction(input: unknown): Promise<ActionState> {
  const parsed = planPriceSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const auth = await requireSuperAdmin();
  if ("error" in auth) return { error: auth.error };

  const supabase = await createClient();
  const { error } = await supabase.from("billing_plan_prices").upsert(
    {
      plan_id: parsed.data.planId,
      billing_cycle: parsed.data.billingCycle,
      currency: parsed.data.currency,
      amount: parsed.data.amount,
      is_active: true,
    },
    { onConflict: "plan_id,billing_cycle,currency" },
  );

  if (error) return { error: error.message };
  revalidatePath("/super-admin/billing-config");
  return {};
}

export async function setPlanPriceActiveAction(priceId: string, isActive: boolean): Promise<ActionState> {
  const auth = await requireSuperAdmin();
  if ("error" in auth) return { error: auth.error };

  const supabase = await createClient();
  const { error } = await supabase
    .from("billing_plan_prices")
    .update({ is_active: isActive })
    .eq("id", priceId);

  if (error) return { error: error.message };
  revalidatePath("/super-admin/billing-config");
  return {};
}

export async function createCouponAction(input: unknown): Promise<ActionState> {
  const parsed = couponSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const auth = await requireSuperAdmin();
  if ("error" in auth) return { error: auth.error };

  const supabase = await createClient();

  let appliesToPlanId: string | null = null;
  if (parsed.data.appliesToPlanCode) {
    const { data: plan } = await supabase
      .from("billing_plans")
      .select("id")
      .eq("code", parsed.data.appliesToPlanCode)
      .single<{ id: string }>();
    appliesToPlanId = plan?.id ?? null;
  }

  const { error } = await supabase.from("coupons").insert({
    code: parsed.data.code,
    type: parsed.data.type as CouponType,
    value: parsed.data.value,
    currency: parsed.data.currency ?? null,
    applies_to_plan_id: appliesToPlanId,
    max_redemptions: parsed.data.maxRedemptions ?? null,
    valid_until: parsed.data.validUntil || null,
    is_active: true,
    created_by: auth.userId,
  });

  if (error) return { error: error.message };
  revalidatePath("/super-admin/billing-config");
  return {};
}

export async function setCouponActiveAction(couponId: string, isActive: boolean): Promise<ActionState> {
  const auth = await requireSuperAdmin();
  if ("error" in auth) return { error: auth.error };

  const supabase = await createClient();
  const { error } = await supabase.from("coupons").update({ is_active: isActive }).eq("id", couponId);

  if (error) return { error: error.message };
  revalidatePath("/super-admin/billing-config");
  return {};
}

export async function createTaxRateAction(input: unknown): Promise<ActionState> {
  const parsed = taxRateSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const auth = await requireSuperAdmin();
  if ("error" in auth) return { error: auth.error };

  const supabase = await createClient();
  const { error } = await supabase.from("tax_rates").insert({
    country_code: parsed.data.countryCode.toUpperCase(),
    name: parsed.data.name,
    rate_percent: parsed.data.ratePercent,
    is_inclusive: parsed.data.isInclusive,
    is_active: true,
  });

  if (error) return { error: error.message };
  revalidatePath("/super-admin/billing-config");
  return {};
}

export async function setTaxRateActiveAction(taxRateId: string, isActive: boolean): Promise<ActionState> {
  const auth = await requireSuperAdmin();
  if ("error" in auth) return { error: auth.error };

  const supabase = await createClient();
  const { error } = await supabase.from("tax_rates").update({ is_active: isActive }).eq("id", taxRateId);

  if (error) return { error: error.message };
  revalidatePath("/super-admin/billing-config");
  return {};
}

export async function setPaymentProviderEnabledAction(
  code: PaymentProviderCode,
  isEnabled: boolean,
): Promise<ActionState> {
  const auth = await requireSuperAdmin();
  if ("error" in auth) return { error: auth.error };

  const supabase = await createClient();
  const { error } = await supabase
    .from("payment_providers")
    .update({ is_enabled: isEnabled })
    .eq("code", code);

  if (error) return { error: error.message };
  revalidatePath("/super-admin/billing-config");
  return {};
}
