import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { settleFeePayment } from "@/features/fee-payments/settle";
import { Button } from "@/components/ui/button";

// Paystack sends the parent back here. The URL is not trusted: the payment is
// confirmed with Paystack itself before anything is recorded.
export default async function PayCallback({ searchParams }: { searchParams: Promise<{ reference?: string; trxref?: string }> }) {
  const sp = await searchParams;
  const reference = sp.reference ?? sp.trxref;
  const supabase = await createClient();

  // Only the parent who started it may see the outcome (row level security).
  const { data: row } = reference
    ? await supabase.from("online_fee_payments").select("student_id").eq("reference", reference).maybeSingle<{ student_id: string }>()
    : { data: null };
  if (!reference || !row) {
    return <p className="rounded-xl border bg-card p-6 text-center">We could not find that payment.</p>;
  }

  const outcome = await settleFeePayment(reference);
  const back = `/parent/children/${row.student_id}?tab=fees`;

  return (
    <div className="mx-auto max-w-md space-y-4 rounded-xl border bg-card p-6 text-center">
      {outcome.status === "succeeded" && (
        <>
          <h1 className="text-xl font-semibold">Payment received</h1>
          <p className="text-muted-foreground">Thank you. Your receipt is ready.</p>
          {outcome.receiptId && (
            <Button nativeButton={false} render={<Link href={`/parent/receipts/${outcome.receiptId}`}>View receipt</Link>} />
          )}
        </>
      )}
      {outcome.status === "pending" && (
        <>
          <h1 className="text-xl font-semibold">Waiting for confirmation</h1>
          <p className="text-muted-foreground">Your bank or network has not confirmed yet. Refresh this page in a minute. Do not pay again.</p>
        </>
      )}
      {outcome.status === "failed" && (
        <>
          <h1 className="text-xl font-semibold">Payment did not go through</h1>
          <p className="text-muted-foreground">{outcome.reason}. You have not been charged for a failed payment.</p>
        </>
      )}
      <div>
        <Link href={back} className="underline">
          Back to fees
        </Link>
      </div>
    </div>
  );
}
