// Pure, no server imports — safe for both client and server components.
// pricing.ts (server-only: DB reads) re-exports these for convenience.
import type { BillingCycle } from "@/types/database";

export const CYCLE_DAYS: Record<BillingCycle, number> = {
  monthly: 30,
  quarterly: 90,
  biannual: 182,
  annual: 365,
};

export const CYCLE_LABELS: Record<BillingCycle, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  biannual: "Biannual",
  annual: "Annual",
};

// Standard SaaS proration: charge/credit the difference between the two
// plans' daily rates for the days remaining in the current period. A
// downgrade yields a negative delta, which callers apply as account credit
// rather than a cash refund.
export function computeProration(params: {
  oldAmount: number;
  oldCycle: BillingCycle;
  newAmount: number;
  newCycle: BillingCycle;
  currentPeriodEnd: Date;
  now?: Date;
}): number {
  const now = params.now ?? new Date();
  const daysRemaining = Math.max(
    0,
    (params.currentPeriodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
  );
  const oldDailyRate = params.oldAmount / CYCLE_DAYS[params.oldCycle];
  const newDailyRate = params.newAmount / CYCLE_DAYS[params.newCycle];
  return Math.round((newDailyRate - oldDailyRate) * daysRemaining * 100) / 100;
}

export function periodEndFor(cycle: BillingCycle, from = new Date()): Date {
  const end = new Date(from);
  end.setDate(end.getDate() + CYCLE_DAYS[cycle]);
  return end;
}
