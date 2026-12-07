import type { BillingPaymentMethod, PaymentProviderCode } from "@/types/database";

export interface InitiatePaymentParams {
  invoiceId: string;
  amount: number;
  currency: string;
  reference: string; // our internal reference, echoed back on the callback/webhook
  payerEmail?: string;
  payerName?: string;
  method?: BillingPaymentMethod;
  callbackUrl: string;
}

export interface InitiatePaymentResult {
  // Where to send the browser for a hosted checkout. Absent for providers
  // (like "manual") that don't redirect anywhere.
  redirectUrl?: string;
  // Human-readable instructions shown inline instead of a redirect
  // (e.g. bank transfer details).
  instructions?: string;
  providerReference: string;
}

export interface VerifyPaymentResult {
  success: boolean;
  providerReference: string;
  amount?: number;
  currency?: string;
  failureReason?: string;
  raw?: unknown;
}

export interface PaymentProvider {
  code: PaymentProviderCode;
  // True only when the required env vars are present. The checkout UI
  // filters providers down to this, so an admin never sees a payment
  // option that would fail the moment they click it.
  isConfigured(): boolean;
  initiate(params: InitiatePaymentParams): Promise<InitiatePaymentResult>;
  verify(providerReference: string): Promise<VerifyPaymentResult>;
}

export class ProviderNotConfiguredError extends Error {
  constructor(providerName: string, envVar: string) {
    super(`${providerName} is not configured. Set ${envVar} to enable it.`);
    this.name = "ProviderNotConfiguredError";
  }
}
