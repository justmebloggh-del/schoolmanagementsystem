import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  availableProviders,
  buildFeeReference,
  isFeeReference,
  normaliseGhanaPhone,
  parseHubtelStatus,
  parsePaystackVerify,
} from "../providers";
import { verifyPaystackSignature } from "@/features/billing/providers/paystack";

const env = { ...process.env };
afterEach(() => {
  process.env = { ...env };
});

describe("references", () => {
  it("are prefixed, unique and URL-safe", () => {
    const refs = new Set(Array.from({ length: 200 }, () => buildFeeReference("stu-1")));
    expect(refs.size).toBe(200);
    for (const r of refs) {
      expect(isFeeReference(r)).toBe(true);
      expect(r).toMatch(/^FEE-[A-Z0-9]+-[A-Z0-9]{10}$/);
    }
    expect(isFeeReference("SUB-123")).toBe(false);
    expect(isFeeReference(null)).toBe(false);
  });
});

describe("normaliseGhanaPhone", () => {
  it("accepts the common formats", () => {
    expect(normaliseGhanaPhone("024 412 3456")).toBe("233244123456");
    expect(normaliseGhanaPhone("+233 24 412 3456")).toBe("233244123456");
    expect(normaliseGhanaPhone("244123456")).toBe("233244123456");
    expect(normaliseGhanaPhone("0501234567")).toBe("233501234567");
  });
  it("rejects bad numbers", () => {
    expect(normaliseGhanaPhone("12345")).toBeNull();
    expect(normaliseGhanaPhone("0144123456")).toBeNull();
    expect(normaliseGhanaPhone("")).toBeNull();
  });
  it("never throws and always returns null or a 12 digit 233 number", () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        const r = normaliseGhanaPhone(s);
        expect(r === null || /^233[235]\d{8}$/.test(r)).toBe(true);
      }),
    );
  });
});

describe("provider responses", () => {
  it("Paystack success converts pesewas to cedis", () => {
    const r = parsePaystackVerify({ status: true, data: { status: "success", amount: 25050, currency: "GHS", reference: "FEE-1" } });
    expect(r).toMatchObject({ state: "success", amount: 250.5, currency: "GHS" });
  });
  it("Paystack failed and abandoned are failures, ongoing is pending", () => {
    expect(parsePaystackVerify({ status: true, data: { status: "failed", gateway_response: "Declined" } }).state).toBe("failed");
    expect(parsePaystackVerify({ status: true, data: { status: "abandoned" } }).state).toBe("failed");
    expect(parsePaystackVerify({ status: true, data: { status: "ongoing" } }).state).toBe("pending");
    expect(parsePaystackVerify({ status: false, message: "x" }).state).toBe("pending");
  });
  it("Hubtel statuses", () => {
    expect(parseHubtelStatus({ Data: { Status: "Success", Amount: 100 } })).toMatchObject({ state: "success", amount: 100 });
    expect(parseHubtelStatus({ Data: { Status: "Paid", Amount: 50 } }).state).toBe("success");
    expect(parseHubtelStatus({ Data: { Status: "Failed" } }).state).toBe("failed");
    expect(parseHubtelStatus({ Data: { Status: "Pending" } }).state).toBe("pending");
    expect(parseHubtelStatus({}).state).toBe("pending");
  });
});

describe("availableProviders", () => {
  const school = { onlinePaymentsEnabled: true, paystackSubaccountCode: "ACCT_x", hubtelPosId: "123" };
  it("needs the switch on, platform keys, and the school's own account", () => {
    delete process.env.PAYSTACK_SECRET_KEY;
    delete process.env.HUBTEL_CLIENT_ID;
    delete process.env.HUBTEL_CLIENT_SECRET;
    expect(availableProviders(school)).toEqual([]);
    process.env.PAYSTACK_SECRET_KEY = "sk_test";
    expect(availableProviders(school)).toEqual(["paystack"]);
    process.env.HUBTEL_CLIENT_ID = "id";
    process.env.HUBTEL_CLIENT_SECRET = "secret";
    expect(availableProviders(school)).toEqual(["paystack", "hubtel"]);
    expect(availableProviders({ ...school, onlinePaymentsEnabled: false })).toEqual([]);
    expect(availableProviders({ ...school, paystackSubaccountCode: null })).toEqual(["hubtel"]);
  });
});

describe("Paystack webhook signature", () => {
  it("accepts the right HMAC-SHA512 and rejects tampering", async () => {
    process.env.PAYSTACK_SECRET_KEY = "sk_test_abc";
    const body = JSON.stringify({ event: "charge.success", data: { reference: "FEE-1" } });
    const sig = createHmac("sha512", "sk_test_abc").update(body).digest("hex");
    expect(await verifyPaystackSignature(body, sig)).toBe(true);
    expect(await verifyPaystackSignature(body + " ", sig)).toBe(false);
    expect(await verifyPaystackSignature(body, null)).toBe(false);
  });
});
