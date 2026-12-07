import type {
  InitiatePaymentParams,
  InitiatePaymentResult,
  PaymentProvider,
  VerifyPaymentResult,
} from "./types";
import { ProviderNotConfiguredError } from "./types";

const API_BASE = "https://api.paystack.co";

function secretKey() {
  return process.env.PAYSTACK_SECRET_KEY;
}

// Real Paystack REST calls (Initialize/Verify Transaction). Activates the
// moment PAYSTACK_SECRET_KEY is set — nothing here needs code changes to
// go live, only the env var and a webhook URL registered in the Paystack
// dashboard pointing at /api/webhooks/paystack.
export const paystackProvider: PaymentProvider = {
  code: "paystack",

  isConfigured() {
    return Boolean(secretKey());
  },

  async initiate(params: InitiatePaymentParams): Promise<InitiatePaymentResult> {
    const key = secretKey();
    if (!key) throw new ProviderNotConfiguredError("Paystack", "PAYSTACK_SECRET_KEY");

    const res = await fetch(`${API_BASE}/transaction/initialize`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: params.payerEmail ?? "billing@gaffer.app",
        amount: Math.round(params.amount * 100), // Paystack expects the smallest currency unit
        currency: params.currency,
        reference: params.reference,
        callback_url: params.callbackUrl,
      }),
    });

    const json = await res.json();
    if (!res.ok || !json.status) {
      throw new Error(json.message ?? "Paystack failed to initialize the transaction");
    }

    return {
      redirectUrl: json.data.authorization_url,
      providerReference: json.data.reference,
    };
  },

  async verify(providerReference: string): Promise<VerifyPaymentResult> {
    const key = secretKey();
    if (!key) throw new ProviderNotConfiguredError("Paystack", "PAYSTACK_SECRET_KEY");

    const res = await fetch(`${API_BASE}/transaction/verify/${encodeURIComponent(providerReference)}`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    const json = await res.json();

    if (!res.ok || !json.status) {
      return { success: false, providerReference, failureReason: json.message, raw: json };
    }

    const data = json.data;
    return {
      success: data.status === "success",
      providerReference,
      amount: data.amount / 100,
      currency: data.currency,
      failureReason: data.status !== "success" ? data.gateway_response : undefined,
      raw: json,
    };
  },
};

// Paystack signs webhook bodies with HMAC-SHA512 of the *raw* request body
// using the secret key; the result must equal the x-paystack-signature
// header. Verified independently against Paystack's published spec — see
// the E2E check that computes this exact digest with a test key.
export async function verifyPaystackSignature(rawBody: string, signatureHeader: string | null) {
  const key = secretKey();
  if (!key || !signatureHeader) return false;
  const { createHmac } = await import("node:crypto");
  const digest = createHmac("sha512", key).update(rawBody).digest("hex");
  return digest === signatureHeader;
}
