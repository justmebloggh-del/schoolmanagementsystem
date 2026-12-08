import { createAdminClient } from "@/lib/supabase/admin";
import { verifyFeePayment, type FeeProvider } from "./providers";

export type SettleOutcome =
  | { status: "succeeded"; receiptId: string | null; receiptNo: number }
  | { status: "failed"; reason: string }
  | { status: "pending" }
  | { status: "unknown" };

/**
 * Settle an online fee payment. Safe to call repeatedly and from anywhere
 * (webhook, return page, "check status" button): it asks the provider for the
 * truth, never trusts the caller, and the database function is idempotent.
 */
export async function settleFeePayment(reference: string): Promise<SettleOutcome> {
  const admin = createAdminClient();
  const { data: row } = await admin
    .from("online_fee_payments")
    .select("id, school_id, provider, status, failure_reason, fee_payment_id")
    .eq("reference", reference)
    .maybeSingle<{ id: string; school_id: string; provider: FeeProvider; status: string; failure_reason: string | null; fee_payment_id: string | null }>();

  if (!row) return { status: "unknown" };

  if (row.status === "succeeded") return receiptFor(row.fee_payment_id);
  if (row.status === "failed") return { status: "failed", reason: row.failure_reason ?? "Payment failed" };

  const { data: school } = await admin
    .from("schools")
    .select("paystack_subaccount_code, hubtel_pos_id")
    .eq("id", row.school_id)
    .single<{ paystack_subaccount_code: string | null; hubtel_pos_id: string | null }>();

  const verified = await verifyFeePayment(row.provider, reference, {
    paystackSubaccountCode: school?.paystack_subaccount_code ?? null,
    hubtelPosId: school?.hubtel_pos_id ?? null,
  });

  if (verified.state === "pending") return { status: "pending" };

  if (verified.state === "failed") {
    await admin.rpc("fail_online_fee_payment", { p_reference: reference, p_reason: verified.reason ?? "Payment failed", p_raw: (verified.raw ?? {}) as never });
    return { status: "failed", reason: verified.reason ?? "Payment failed" };
  }

  const { data: receiptNo, error } = await admin.rpc("finalize_online_fee_payment", {
    p_reference: reference,
    p_amount: verified.amount ?? 0,
    p_raw: (verified.raw ?? {}) as never,
  });
  if (error) return { status: "pending" }; // transient: the next webhook or check retries
  if (receiptNo === -1) return { status: "failed", reason: "The amount paid did not match. Contact the school." };

  const { data: after } = await admin
    .from("online_fee_payments")
    .select("fee_payment_id")
    .eq("reference", reference)
    .single<{ fee_payment_id: string | null }>();
  return receiptFor(after?.fee_payment_id ?? null, receiptNo as number);
}

async function receiptFor(feePaymentId: string | null, knownNo?: number): Promise<SettleOutcome> {
  if (!feePaymentId) return { status: "succeeded", receiptId: null, receiptNo: knownNo ?? 0 };
  const admin = createAdminClient();
  const { data } = await admin
    .from("receipts")
    .select("id, receipt_no")
    .eq("fee_payment_id", feePaymentId)
    .maybeSingle<{ id: string; receipt_no: number }>();
  return { status: "succeeded", receiptId: data?.id ?? null, receiptNo: data?.receipt_no ?? knownNo ?? 0 };
}
