import type {
  InitiatePaymentParams,
  InitiatePaymentResult,
  PaymentProvider,
  VerifyPaymentResult,
} from "./types";
import { ProviderNotConfiguredError } from "./types";

const API_BASE = "https://api.flutterwave.com/v3";

function secretKey() {
  return process.env.FLUTTERWAVE_SECRET_KEY;
}

// Real Flutterwave v3 REST calls (Standard checkout + verify-by-reference).
export const flutterwaveProvider: PaymentProvider = {
  code: "flutterwave",

  isConfigured() {
    return Boolean(secretKey());
  },

  async initiate(params: InitiatePaymentParams): Promise<InitiatePaymentResult> {
    const key = secretKey();
    if (!key) throw new ProviderNotConfiguredError("Flutterwave", "FLUTTERWAVE_SECRET_KEY");

    const res = await fetch(`${API_BASE}/payments`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tx_ref: params.reference,
        amount: params.amount,
        currency: params.currency,
        redirect_url: params.callbackUrl,
        customer: {
          email: params.payerEmail ?? "billing@gaffer.app",
          name: params.payerName ?? "School Administrator",
        },
      }),
    });

    const json = await res.json();
    if (!res.ok || json.status !== "success") {
      throw new Error(json.message ?? "Flutterwave failed to initialize the payment");
    }

    return {
      redirectUrl: json.data.link,
      providerReference: params.reference,
    };
  },

  async verify(providerReference: string): Promise<VerifyPaymentResult> {
    const key = secretKey();
    if (!key) throw new ProviderNotConfiguredError("Flutterwave", "FLUTTERWAVE_SECRET_KEY");

    const res = await fetch(
      `${API_BASE}/transactions/verify_by_reference?tx_ref=${encodeURIComponent(providerReference)}`,
      { headers: { Authorization: `Bearer ${key}` } },
    );
    const json = await res.json();

    if (!res.ok || json.status !== "success") {
      return { success: false, providerReference, failureReason: json.message, raw: json };
    }

    const data = json.data;
    return {
      success: data.status === "successful",
      providerReference,
      amount: data.amount,
      currency: data.currency,
      failureReason: data.status !== "successful" ? data.processor_response : undefined,
      raw: json,
    };
  },
};

// Flutterwave doesn't sign webhooks with HMAC — it echoes back a static
// secret hash you configure in their dashboard, sent as the `verif-hash`
// header, compared with plain equality.
export function verifyFlutterwaveSignature(signatureHeader: string | null) {
  const expected = process.env.FLUTTERWAVE_WEBHOOK_SECRET_HASH;
  if (!expected || !signatureHeader) return false;
  return signatureHeader === expected;
}
