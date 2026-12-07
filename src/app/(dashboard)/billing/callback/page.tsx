import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProvider } from "@/features/billing/providers/registry";
import { finalizePaidInvoice } from "@/features/billing/invoicing";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PaymentProviderCode } from "@/types/database";

// Where hosted-checkout providers (Paystack/Flutterwave) redirect the
// browser back after payment. The webhook is the source of truth for
// finalizing the invoice, but this gives the admin an immediate result
// instead of staring at a spinner until the webhook arrives — it calls the
// same verify() the webhook would, and finalizePaidInvoice is idempotent
// either way.
export default async function BillingCallbackPage({
  searchParams,
}: {
  searchParams: Promise<{ invoiceId?: string }>;
}) {
  const { invoiceId } = await searchParams;

  if (!invoiceId) {
    redirect("/billing");
  }

  const supabase = await createClient();
  const { data: payment } = await supabase
    .from("payments")
    .select("id, provider, provider_reference, status, amount")
    .eq("invoice_id", invoiceId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<{
      id: string;
      provider: PaymentProviderCode;
      provider_reference: string | null;
      status: string;
      amount: number;
    }>();

  if (payment && payment.status !== "succeeded" && payment.provider_reference) {
    try {
      const provider = getProvider(payment.provider);
      const result = await provider.verify(payment.provider_reference);
      if (result.success) {
        const admin = createAdminClient();
        await admin
          .from("payments")
          .update({ status: "succeeded", verified_at: new Date().toISOString() })
          .eq("id", payment.id);
        await finalizePaidInvoice(invoiceId, result.amount ?? payment.amount);
      }
    } catch {
      // Fall through — the webhook will finalize this shortly if verify()
      // couldn't reach the provider right now.
    }
  }

  redirect("/billing");
}
