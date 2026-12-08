import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyHubtelCallback } from "@/features/billing/providers/hubtel";
import { finalizePaidInvoice } from "@/features/billing/invoicing";
import { isFeeReference } from "@/features/fee-payments/providers";
import { settleFeePayment } from "@/features/fee-payments/settle";

// Hubtel callback. See providers/hubtel.ts — Hubtel's callback signing
// scheme hasn't been verified against a live account, so this requires an
// explicit HUBTEL_CALLBACK_SECRET shared secret (sent as a query param)
// rather than trusting an unconfirmed signature format.
export async function POST(request: Request) {
  const url = new URL(request.url);
  if (!verifyHubtelCallback(url.searchParams.get("secret"))) {
    return NextResponse.json({ error: "Invalid callback secret" }, { status: 401 });
  }

  const event = await request.json();

  // School-fee payments by parents: the callback is only a nudge. Settlement
  // re-checks the status with Hubtel before recording anything.
  const feeRef: string | undefined = event.Data?.ClientReference ?? event.ClientReference;
  if (isFeeReference(feeRef)) {
    await settleFeePayment(feeRef);
    return NextResponse.json({ received: true });
  }

  if (event.Data?.Status !== "Success" && event.Data?.Status !== "Paid") {
    return NextResponse.json({ received: true });
  }

  const reference: string = event.Data?.ClientReference ?? event.ClientReference;
  const admin = createAdminClient();

  const { data: payment } = await admin
    .from("payments")
    .select("id, invoice_id, status")
    .eq("provider", "hubtel")
    .eq("provider_reference", reference)
    .maybeSingle<{ id: string; invoice_id: string | null; status: string }>();

  if (!payment) {
    return NextResponse.json({ error: "Unknown payment reference" }, { status: 404 });
  }
  if (payment.status === "succeeded") {
    return NextResponse.json({ received: true });
  }

  await admin
    .from("payments")
    .update({ status: "succeeded", verified_at: new Date().toISOString(), raw_payload: event })
    .eq("id", payment.id);

  if (payment.invoice_id) {
    await finalizePaidInvoice(payment.invoice_id, event.Data?.Amount ?? 0);
  }

  return NextResponse.json({ received: true });
}
