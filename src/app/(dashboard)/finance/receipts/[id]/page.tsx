import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDate, fullName } from "@/lib/format";
import { formatGHS, toPesewas } from "@/lib/money";
import { PrintButton } from "./print-button";

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: receipt } = await supabase
    .from("receipts")
    .select("id, receipt_no, issued_at, fee_payment_id")
    .eq("id", id)
    .maybeSingle();
  if (!receipt) notFound();

  const { data: payment } = await supabase
    .from("fee_payments")
    .select("amount, method, reference, paid_on, student:student_id(first_name, last_name, student_code), fee:fee_structure_id(name)")
    .eq("id", receipt.fee_payment_id)
    .single<{
      amount: number;
      method: string;
      reference: string | null;
      paid_on: string;
      student: { first_name: string; last_name: string; student_code: string } | null;
      fee: { name: string } | null;
    }>();
  const { data: school } = await supabase.from("schools").select("name").limit(1).maybeSingle<{ name: string }>();
  if (!payment) notFound();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="rounded-lg border bg-white p-8 text-black print:border-0">
        <h1 className="text-xl font-semibold">{school?.name ?? "School"}</h1>
        <p className="text-sm text-neutral-600">Official receipt</p>
        <dl className="mt-6 grid grid-cols-2 gap-y-2 text-sm">
          <dt className="text-neutral-600">Receipt no.</dt>
          <dd className="font-medium">{String(receipt.receipt_no).padStart(6, "0")}</dd>
          <dt className="text-neutral-600">Date</dt>
          <dd>{formatDate(payment.paid_on)}</dd>
          <dt className="text-neutral-600">Received for</dt>
          <dd>
            {fullName(payment.student)} ({payment.student?.student_code})
          </dd>
          <dt className="text-neutral-600">Fee</dt>
          <dd>{payment.fee?.name ?? "School fees"}</dd>
          <dt className="text-neutral-600">Method</dt>
          <dd className="capitalize">{payment.method.replace("_", " ")}</dd>
          <dt className="text-neutral-600">Reference</dt>
          <dd>{payment.reference ?? "—"}</dd>
          <dt className="text-neutral-600">Amount</dt>
          <dd className="text-lg font-semibold">{formatGHS(toPesewas(payment.amount))}</dd>
        </dl>
        <p className="mt-8 text-xs text-neutral-500">Paid directly to the school. Gaffer does not handle fees.</p>
      </div>
      <PrintButton />
    </div>
  );
}
