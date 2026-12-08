import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyPaystackSignature } from "@/features/billing/providers/paystack";
import { finalizePaidInvoice } from "@/features/billing/invoicing";
import { isFeeReference } from "@/features/fee-payments/providers";
import { settleFeePayment } from "@/features/fee-payments/settle";

// Paystack webhook: charge.success events finalize the matching invoice.
// Verified via HMAC-SHA512 of the raw body against PAYSTACK_SECRET_KEY;
// see providers/paystack.ts for the exact digest and an offline test of it.
export async function POST(request: Request) {
  if (!process.env.PAYSTACK_SECRET_KEY) {
    return NextResponse.json({ error: "Paystack is not configured" }, { status: 501 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");

  if (!(await verifyPaystackSignature(rawBody, signature))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const event = JSON.parse(rawBody);
  if (event.event !== "charge.success") {
    return NextResponse.json({ received: true });
  }

  const reference: string = event.data.reference;

  // School-fee payments by parents: confirm with Paystack, then record once.
  if (isFeeReference(reference)) {
    await settleFeePayment(reference);
    return NextResponse.json({ received: true });
  }

  const admin = createAdminClient();

  const { data: payment } = await admin
    .from("payments")
    .select("id, invoice_id, status")
    .eq("provider", "paystack")
    .eq("provider_reference", reference)
    .maybeSingle<{ id: string; invoice_id: string | null; status: string }>();

  if (!payment) {
    return NextResponse.json({ error: "Unknown payment reference" }, { status: 404 });
  }
  // Idempotent: a re-delivered webhook for an already-succeeded payment is
  // a no-op, never a second charge/activation.
  if (payment.status === "succeeded") {
    return NextResponse.json({ received: true });
  }

  await admin
    .from("payments")
    .update({ status: "succeeded", verified_at: new Date().toISOString(), raw_payload: event })
    .eq("id", payment.id);

  if (payment.invoice_id) {
    await finalizePaidInvoice(payment.invoice_id, event.data.amount / 100);
  }

  return NextResponse.json({ received: true });
}
