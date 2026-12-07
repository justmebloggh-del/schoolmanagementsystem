import { z } from "zod";

export const billingCycles = ["monthly", "quarterly", "biannual", "annual"] as const;
export const billingCurrencies = ["GHS", "USD", "GBP", "EUR"] as const;
export const planCodes = ["starter", "professional", "enterprise"] as const;

export const checkoutSchema = z.object({
  planCode: z.enum(planCodes),
  billingCycle: z.enum(billingCycles),
  providerCode: z.enum(["manual", "paystack", "flutterwave", "hubtel"]),
  couponCode: z.string().max(60).optional(),
  payerEmail: z.string().email().optional(),
  payerPhone: z.string().max(20).optional(),
});

export const manualPaymentSchema = z.object({
  invoiceId: z.string().uuid(),
  amount: z.coerce.number().positive(),
  method: z.enum(["bank_transfer", "manual", "mobile_money", "card", "ussd", "qr"]),
  reference: z.string().max(120).optional(),
  notes: z.string().max(500).optional(),
});

export const billingProfileSchema = z.object({
  billingName: z.string().max(200).optional(),
  billingEmail: z.string().email().optional(),
  billingAddress: z.string().max(500).optional(),
  countryCode: z.string().length(2).optional(),
  taxId: z.string().max(60).optional(),
  currency: z.enum(billingCurrencies),
});
