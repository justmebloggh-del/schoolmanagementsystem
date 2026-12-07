import { createClient } from "@/lib/supabase/server";
import type { BillingCurrency, BillingCycle, PlanCode } from "@/types/database";

export { CYCLE_DAYS, CYCLE_LABELS, computeProration, periodEndFor } from "./pricing-constants";

export interface PlanWithPrices {
  id: string;
  code: PlanCode;
  name: string;
  description: string | null;
  student_limit: number | null;
  features: string[];
  prices: { billing_cycle: BillingCycle; currency: BillingCurrency; amount: number }[];
}

export async function getActivePlans(): Promise<PlanWithPrices[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("billing_plans")
    .select("id, code, name, description, student_limit, features, billing_plan_prices(billing_cycle, currency, amount, is_active)")
    .eq("is_active", true)
    .order("sort_order")
    .returns<
      (Omit<PlanWithPrices, "prices"> & {
        billing_plan_prices: (PlanWithPrices["prices"][number] & { is_active: boolean })[];
      })[]
    >();

  return (data ?? []).map((p) => ({
    ...p,
    prices: p.billing_plan_prices.filter((price) => price.is_active),
  }));
}

export function findPrice(
  plan: PlanWithPrices,
  cycle: BillingCycle,
  currency: BillingCurrency,
): number | null {
  return plan.prices.find((p) => p.billing_cycle === cycle && p.currency === currency)?.amount ?? null;
}

export interface TaxResult {
  taxTotal: number;
  ratePercent: number;
  isInclusive: boolean;
  ratelabel: string | null;
}

export async function computeTax(
  taxableAmount: number,
  countryCode: string,
  isTaxExempt: boolean,
): Promise<TaxResult> {
  if (isTaxExempt || taxableAmount <= 0) {
    return { taxTotal: 0, ratePercent: 0, isInclusive: false, ratelabel: null };
  }

  const supabase = await createClient();
  const { data: rate } = await supabase
    .from("tax_rates")
    .select("name, rate_percent, is_inclusive")
    .eq("country_code", countryCode)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle<{ name: string; rate_percent: number; is_inclusive: boolean }>();

  if (!rate || rate.rate_percent === 0) {
    return { taxTotal: 0, ratePercent: 0, isInclusive: false, ratelabel: rate?.name ?? null };
  }

  const taxTotal = rate.is_inclusive
    ? 0 // already included in the quoted price; nothing added on top
    : Math.round(taxableAmount * (rate.rate_percent / 100) * 100) / 100;

  return { taxTotal, ratePercent: rate.rate_percent, isInclusive: rate.is_inclusive, ratelabel: rate.name };
}
