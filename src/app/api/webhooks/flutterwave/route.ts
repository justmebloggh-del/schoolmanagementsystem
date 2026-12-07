import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyFlutterwaveSignature } from "@/features/billing/providers/flutterwave";
import { finalizePaidInvoice } from "@/features/billing/invoicing";

// Flutterwave webhook: verified via the static `verif-hash` header you
// configure in the Flutterwave dashboard (FLUTTERWAVE_WEBHOOK_SECRET_HASH),
// not an HMAC — that's how Flutterwave's webhook auth works.
export async function POST(request: Request) {
  if (!process.env.FLUTTERWAVE_SECRET_KEY) {
    return NextResponse.json({ error: "Flutterwave is not configured" }, { status: 501 });
  }

  const signature = request.headers.get("verif-hash");
  if (!verifyFlutterwaveSignature(signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const event = await request.json();
  if (event.data?.status !== "successful") {
    return NextResponse.json({ received: true });
  }

  const reference: string = event.data.tx_ref;
  const admin = createAdminClient();

  const { data: payment } = await admin
    .from("payments")
    .select("id, invoice_id, status")
    .eq("provider", "flutterwave")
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
    await finalizePaidInvoice(payment.invoice_id, event.data.amount);
  }

  return NextResponse.json({ received: true });
}
