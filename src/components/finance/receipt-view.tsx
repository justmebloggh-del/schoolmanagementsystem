import { formatDate, fullName } from "@/lib/format";
import { formatGHS, toPesewas } from "@/lib/money";
import { KenteStrip } from "@/components/brand/kente-strip";

export interface ReceiptData {
  receiptNo: number;
  schoolName: string;
  paidOn: string;
  student: { first_name: string; last_name: string; student_code: string } | null;
  feeName: string | null;
  method: string;
  reference: string | null;
  amount: number;
}

/** One receipt layout for staff and parents. Prints cleanly in black and white on A4. */
export function ReceiptView({ r }: { r: ReceiptData }) {
  return (
    <div className="overflow-hidden rounded-lg border bg-white text-black print:border-0">
      <KenteStrip size="md" />
      <div className="p-8">
        <h1 className="text-xl font-semibold">{r.schoolName}</h1>
        <p className="text-sm text-neutral-600">Official receipt</p>
        <dl className="mt-6 grid grid-cols-2 gap-y-2 text-sm">
          <dt className="text-neutral-600">Receipt no.</dt>
          <dd className="font-medium tabular-nums">{String(r.receiptNo).padStart(6, "0")}</dd>
          <dt className="text-neutral-600">Date</dt>
          <dd>{formatDate(r.paidOn)}</dd>
          <dt className="text-neutral-600">Received for</dt>
          <dd>
            {fullName(r.student)} ({r.student?.student_code})
          </dd>
          <dt className="text-neutral-600">Fee</dt>
          <dd>{r.feeName ?? "School fees"}</dd>
          <dt className="text-neutral-600">Method</dt>
          <dd className="capitalize">{r.method.replace("_", " ")}</dd>
          <dt className="text-neutral-600">Reference</dt>
          <dd className="break-all">{r.reference ?? "—"}</dd>
          <dt className="text-neutral-600">Amount</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatGHS(toPesewas(r.amount))}</dd>
        </dl>
        <p className="mt-8 text-xs text-neutral-500">Paid directly to the school. Gaffer does not hold fees.</p>
      </div>
    </div>
  );
}
