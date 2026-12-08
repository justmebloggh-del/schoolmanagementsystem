import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { ReceiptData } from "@/components/finance/receipt-view";

/** Loads one receipt with everything the receipt needs. Row level security decides who may see it. */
export async function loadReceipt(supabase: SupabaseClient<Database>, receiptId: string): Promise<ReceiptData | null> {
  const { data: receipt } = await supabase
    .from("receipts")
    .select("id, receipt_no, fee_payment_id")
    .eq("id", receiptId)
    .maybeSingle<{ id: string; receipt_no: number; fee_payment_id: string }>();
  if (!receipt) return null;

  const { data: payment } = await supabase
    .from("fee_payments")
    .select("amount, method, reference, paid_on, student:student_id(first_name, last_name, student_code), fee:fee_structure_id(name), school:school_id(name)")
    .eq("id", receipt.fee_payment_id)
    .single<{
      amount: number;
      method: string;
      reference: string | null;
      paid_on: string;
      student: { first_name: string; last_name: string; student_code: string } | null;
      fee: { name: string } | null;
      school: { name: string } | null;
    }>();
  if (!payment) return null;

  return {
    receiptNo: receipt.receipt_no,
    schoolName: payment.school?.name ?? "School",
    paidOn: payment.paid_on,
    student: payment.student,
    feeName: payment.fee?.name ?? null,
    method: payment.method,
    reference: payment.reference,
    amount: Number(payment.amount),
  };
}
