import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ReceiptView } from "@/components/finance/receipt-view";
import { loadReceipt } from "@/features/fee-payments/queries";
import { PrintButton } from "@/app/(dashboard)/finance/receipts/[id]/print-button";

export default async function ParentReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await loadReceipt(await createClient(), id);
  if (!data) notFound();
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <ReceiptView r={data} />
      <PrintButton />
    </div>
  );
}
