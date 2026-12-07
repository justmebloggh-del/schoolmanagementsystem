import type {
  InitiatePaymentParams,
  InitiatePaymentResult,
  PaymentProvider,
  VerifyPaymentResult,
} from "./types";

// Bank transfer / manual: always available, needs no external API. An admin
// records the payment themselves once the transfer clears (see
// recordManualPaymentAction) — verify() here is only a fallback and always
// reports "not yet confirmed" since there's no gateway to ask.
export const manualProvider: PaymentProvider = {
  code: "manual",

  isConfigured() {
    return true;
  },

  async initiate(params: InitiatePaymentParams): Promise<InitiatePaymentResult> {
    return {
      instructions:
        "Transfer the invoice total to the school's designated bank account " +
        "using the invoice number as the payment reference, then ask an " +
        "administrator to record the payment against this invoice.",
      providerReference: params.reference,
    };
  },

  async verify(providerReference: string): Promise<VerifyPaymentResult> {
    return {
      success: false,
      providerReference,
      failureReason: "Manual payments are confirmed by an administrator, not verified automatically.",
    };
  },
};
