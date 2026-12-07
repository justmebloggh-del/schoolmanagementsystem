import { z } from "zod";
import { billingCurrencies, billingCycles, planCodes } from "@/features/billing/validations";

export const updatePlanSchema = z.object({
  planId: z.string().uuid(),
  name: z.string().min(1).max(120),
  description: z.string().max(500).optional(),
  studentLimit: z.coerce.number().int().positive().optional(),
  isActive: z.coerce.boolean(),
  sortOrder: z.coerce.number().int(),
});

export const planPriceSchema = z.object({
  planId: z.string().uuid(),
  billingCycle: z.enum(billingCycles),
  currency: z.enum(billingCurrencies),
  amount: z.coerce.number().positive(),
});

export const couponSchema = z.object({
  code: z
    .string()
    .min(3)
    .max(40)
    .transform((v) => v.toUpperCase()),
  type: z.enum(["percent", "fixed", "free_months"]),
  value: z.coerce.number().positive(),
  currency: z.enum(billingCurrencies).optional(),
  appliesToPlanCode: z.enum(planCodes).optional(),
  maxRedemptions: z.coerce.number().int().positive().optional(),
  validUntil: z.string().optional(),
});

export const taxRateSchema = z.object({
  countryCode: z.string().length(2),
  name: z.string().min(1).max(120),
  ratePercent: z.coerce.number().min(0).max(100),
  isInclusive: z.coerce.boolean(),
});
