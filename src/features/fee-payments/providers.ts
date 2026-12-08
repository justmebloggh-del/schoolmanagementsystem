import { createHash } from "node:crypto";

/**
 * Online school-fee payments through Paystack and Hubtel. Money settles to the
 * school's own account (Paystack subaccount split, Hubtel school POS); Gaffer
 * never holds it. A payment is only ever recorded after `verify` confirms it
 * with the provider's API, so a forged webhook or callback cannot create one.
 */
export type FeeProvider = "paystack" | "hubtel";

export interface SchoolPayConfig {
  paystackSubaccountCode: string | null;
  hubtelPosId: string | null;
}

export type VerifyState = "success" | "failed" | "pending";

export interface FeeVerifyResult {
  state: VerifyState;
  /** Amount in cedis as reported by the provider. */
  amount?: number;
  currency?: string;
  providerReference?: string;
  reason?: string;
  raw?: unknown;
}

export interface FeeInitiateInput {
  provider: FeeProvider;
  reference: string;
  amount: number; // cedis
  email: string;
  name?: string;
  phone?: string;
  network?: "mtn-gh" | "vodafone-gh" | "tigo-gh";
  callbackUrl: string;
  school: SchoolPayConfig;
  description: string;
}

export interface FeeInitiateResult {
  redirectUrl?: string;
  instructions?: string;
  providerReference?: string;
}

export function providerConfigured(provider: FeeProvider): boolean {
  if (provider === "paystack") return Boolean(process.env.PAYSTACK_SECRET_KEY);
  return Boolean(process.env.HUBTEL_CLIENT_ID && process.env.HUBTEL_CLIENT_SECRET);
}

/** Which providers a school can offer right now. */
export function availableProviders(school: SchoolPayConfig & { onlinePaymentsEnabled: boolean }): FeeProvider[] {
  if (!school.onlinePaymentsEnabled) return [];
  const out: FeeProvider[] = [];
  if (providerConfigured("paystack") && school.paystackSubaccountCode) out.push("paystack");
  if (providerConfigured("hubtel") && school.hubtelPosId) out.push("hubtel");
  return out;
}

/** Unique, unguessable, URL-safe. The "FEE-" prefix routes shared webhooks. */
export function buildFeeReference(studentId: string, now = Date.now()): string {
  const salt = createHash("sha256").update(`${studentId}:${now}:${Math.random()}`).digest("hex").slice(0, 10);
  return `FEE-${now.toString(36).toUpperCase()}-${salt.toUpperCase()}`;
}

export function isFeeReference(ref: string | null | undefined): ref is string {
  return typeof ref === "string" && ref.startsWith("FEE-");
}

/** Ghana mobile numbers to international form (233XXXXXXXXX). Returns null if invalid. */
export function normaliseGhanaPhone(input: string): string | null {
  const digits = input.replace(/[^\d]/g, "");
  let national: string;
  if (digits.startsWith("233") && digits.length === 12) national = digits.slice(3);
  else if (digits.startsWith("0") && digits.length === 10) national = digits.slice(1);
  else if (digits.length === 9) national = digits;
  else return null;
  return /^[235][0-9]{8}$/.test(national) ? `233${national}` : null;
}

// ---- Paystack ------------------------------------------------------------
// PAYSTACK_API_BASE lets tests point at a local fake. Never set it in production.
const PAYSTACK = process.env.PAYSTACK_API_BASE ?? "https://api.paystack.co";

export function parsePaystackVerify(json: {
  status?: boolean;
  message?: string;
  data?: { status?: string; amount?: number; currency?: string; reference?: string; gateway_response?: string };
}): FeeVerifyResult {
  if (!json.status || !json.data) return { state: "pending", reason: json.message, raw: json };
  const d = json.data;
  if (d.status === "success") {
    return { state: "success", amount: (d.amount ?? 0) / 100, currency: d.currency, providerReference: d.reference, raw: json };
  }
  if (d.status === "failed" || d.status === "abandoned" || d.status === "reversed") {
    return { state: "failed", reason: d.gateway_response ?? d.status, raw: json };
  }
  return { state: "pending", raw: json };
}

async function paystackInitiate(i: FeeInitiateInput): Promise<FeeInitiateResult> {
  if (!i.school.paystackSubaccountCode) throw new Error("This school has not set up Paystack payments");
  const res = await fetch(`${PAYSTACK}/transaction/initialize`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      email: i.email,
      amount: Math.round(i.amount * 100),
      currency: "GHS",
      reference: i.reference,
      callback_url: i.callbackUrl,
      subaccount: i.school.paystackSubaccountCode,
      channels: ["mobile_money", "card", "bank_transfer"],
      metadata: { purpose: "school_fees", description: i.description },
    }),
  });
  const json = await res.json();
  if (!res.ok || !json.status) throw new Error(json.message ?? "Paystack could not start the payment");
  return { redirectUrl: json.data.authorization_url, providerReference: json.data.reference };
}

async function paystackVerify(reference: string): Promise<FeeVerifyResult> {
  const res = await fetch(`${PAYSTACK}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
  });
  const json = await res.json();
  if (!res.ok) return { state: "pending", reason: json.message, raw: json };
  return parsePaystackVerify(json);
}

// ---- Hubtel --------------------------------------------------------------
// Hubtel's Receive Money (mobile money prompt) API. Field names have changed
// between versions; confirm against a live sandbox before taking real payments.
export function parseHubtelStatus(json: { Data?: { Status?: string; Amount?: number; TransactionId?: string; Description?: string }; Message?: string }): FeeVerifyResult {
  const status = (json.Data?.Status ?? "").toLowerCase();
  if (status === "success" || status === "paid") {
    return { state: "success", amount: json.Data?.Amount, currency: "GHS", providerReference: json.Data?.TransactionId, raw: json };
  }
  if (status === "failed" || status === "cancelled" || status === "expired" || status === "unpaid") {
    return { state: "failed", reason: json.Data?.Description ?? status, raw: json };
  }
  return { state: "pending", raw: json };
}

function hubtelAuth() {
  return Buffer.from(`${process.env.HUBTEL_CLIENT_ID}:${process.env.HUBTEL_CLIENT_SECRET}`).toString("base64");
}

async function hubtelInitiate(i: FeeInitiateInput): Promise<FeeInitiateResult> {
  if (!i.school.hubtelPosId) throw new Error("This school has not set up Hubtel payments");
  const phone = i.phone ? normaliseGhanaPhone(i.phone) : null;
  if (!phone) throw new Error("Enter a valid Ghana mobile money number");
  const res = await fetch(`https://rmp.hubtel.com/merchantaccount/merchants/${i.school.hubtelPosId}/receive/mobilemoney`, {
    method: "POST",
    headers: { Authorization: `Basic ${hubtelAuth()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      CustomerName: i.name ?? "Parent",
      CustomerMsisdn: phone,
      CustomerEmail: i.email,
      Channel: i.network ?? "mtn-gh",
      Amount: i.amount,
      PrimaryCallbackUrl: i.callbackUrl,
      Description: i.description,
      ClientReference: i.reference,
    }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.Message ?? "Hubtel could not start the payment");
  return {
    instructions: "Approve the payment prompt on your phone. This page updates when it goes through.",
    providerReference: json.Data?.TransactionId ?? i.reference,
  };
}

async function hubtelVerify(reference: string, school: SchoolPayConfig): Promise<FeeVerifyResult> {
  if (!school.hubtelPosId) return { state: "pending", reason: "No Hubtel POS configured" };
  const res = await fetch(
    `https://rmp.hubtel.com/merchantaccount/merchants/${school.hubtelPosId}/transactions/status?clientReference=${encodeURIComponent(reference)}`,
    { headers: { Authorization: `Basic ${hubtelAuth()}` } },
  );
  const json = await res.json();
  if (!res.ok) return { state: "pending", reason: json.Message, raw: json };
  return parseHubtelStatus(json);
}

// ---- Public entry points -------------------------------------------------
export function initiateFeePayment(i: FeeInitiateInput): Promise<FeeInitiateResult> {
  if (!providerConfigured(i.provider)) throw new Error("That payment method is not available right now");
  return i.provider === "paystack" ? paystackInitiate(i) : hubtelInitiate(i);
}

export function verifyFeePayment(provider: FeeProvider, reference: string, school: SchoolPayConfig): Promise<FeeVerifyResult> {
  return provider === "paystack" ? paystackVerify(reference) : hubtelVerify(reference, school);
}
