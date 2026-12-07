import type {
  InitiatePaymentParams,
  InitiatePaymentResult,
  PaymentProvider,
  VerifyPaymentResult,
} from "./types";
import { ProviderNotConfiguredError } from "./types";

// Hubtel's Receive Money API charges a mobile money number directly rather
// than redirecting to a hosted page, so it needs a phone number the generic
// InitiatePaymentParams doesn't carry — checkout must collect one before
// calling this provider for Hubtel specifically.
//
// NOTE: implemented against Hubtel's publicly documented Receive Money
// Prepaid API shape (POS_ID / Basic Auth client id+secret). Hubtel's API
// has changed field names across versions in the past — confirm this
// against a live Hubtel sandbox account before taking real payments.
export interface HubtelInitiateParams extends InitiatePaymentParams {
  payerPhone: string;
  channel?: "mtn-gh" | "vodafone-gh" | "tigo-gh";
}

function credentials() {
  const posId = process.env.HUBTEL_POS_ID;
  const clientId = process.env.HUBTEL_CLIENT_ID;
  const clientSecret = process.env.HUBTEL_CLIENT_SECRET;
  if (!posId || !clientId || !clientSecret) return null;
  return { posId, clientId, clientSecret };
}

export const hubtelProvider: PaymentProvider = {
  code: "hubtel",

  isConfigured() {
    return credentials() !== null;
  },

  async initiate(params: InitiatePaymentParams): Promise<InitiatePaymentResult> {
    const creds = credentials();
    if (!creds) throw new ProviderNotConfiguredError("Hubtel", "HUBTEL_POS_ID / HUBTEL_CLIENT_ID / HUBTEL_CLIENT_SECRET");

    const hubtelParams = params as HubtelInitiateParams;
    if (!hubtelParams.payerPhone) {
      throw new Error("A mobile money number is required for Hubtel payments");
    }

    const auth = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString("base64");
    const res = await fetch(
      `https://rmp.hubtel.com/merchantaccount/merchants/${creds.posId}/receive/mobilemoney`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          CustomerName: params.payerName ?? "School Administrator",
          CustomerMsisdn: hubtelParams.payerPhone,
          Channel: hubtelParams.channel ?? "mtn-gh",
          Amount: params.amount,
          PrimaryCallbackUrl: params.callbackUrl,
          Description: "Gaffer subscription payment",
          ClientReference: params.reference,
        }),
      },
    );

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.Message ?? "Hubtel failed to initiate the charge");
    }

    return {
      instructions: "Approve the payment prompt sent to your mobile money number.",
      providerReference: json.Data?.TransactionId ?? params.reference,
    };
  },

  async verify(providerReference: string): Promise<VerifyPaymentResult> {
    const creds = credentials();
    if (!creds) throw new ProviderNotConfiguredError("Hubtel", "HUBTEL_POS_ID / HUBTEL_CLIENT_ID / HUBTEL_CLIENT_SECRET");

    const auth = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString("base64");
    const res = await fetch(
      `https://rmp.hubtel.com/merchantaccount/merchants/${creds.posId}/transactions/status?clientReference=${encodeURIComponent(providerReference)}`,
      { headers: { Authorization: `Basic ${auth}` } },
    );
    const json = await res.json();

    if (!res.ok) {
      return { success: false, providerReference, failureReason: json.Message, raw: json };
    }

    return {
      success: json.Data?.Status === "Success" || json.Data?.Status === "Paid",
      providerReference,
      amount: json.Data?.Amount,
      currency: "GHS",
      failureReason: json.Data?.Status !== "Success" ? json.Data?.Status : undefined,
      raw: json,
    };
  },
};

// Hubtel signs callback payloads with a shared secret in a way that varies
// by integration type; until confirmed against a live account, treat
// callbacks as untrusted and require an explicit HUBTEL_CALLBACK_SECRET
// match (sent as a query param or header you configure on your end) rather
// than pretending to validate a scheme that hasn't been verified.
export function verifyHubtelCallback(providedSecret: string | null) {
  const expected = process.env.HUBTEL_CALLBACK_SECRET;
  if (!expected || !providedSecret) return false;
  return providedSecret === expected;
}
