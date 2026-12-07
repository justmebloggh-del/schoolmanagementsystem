import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";
import { RecordDialog } from "@/components/dashboard/record-dialog";
import { ActionButton } from "@/components/dashboard/action-button";
import { activeStudentOptions } from "@/lib/students-options";
import { formatDate, fullName } from "@/lib/format";
import { formatGHS, toPesewas } from "@/lib/money";
import { confirmProofAction, recordProofAction, rejectProofAction } from "@/features/ops/actions";

type Proof = {
  id: string;
  amount: number;
  method: string;
  reference: string | null;
  status: string;
  rejection_reason: string | null;
  created_at: string;
  fee_payment_id: string | null;
  student: { first_name: string; last_name: string } | null;
  receipt: { id: string; receipt_no: number }[] | null;
};

export default async function ProofsPage() {
  const supabase = await createClient();
  const [students, { data: proofs }] = await Promise.all([
    activeStudentOptions(),
    supabase
      .from("payment_proofs")
      .select("id, amount, method, reference, status, rejection_reason, created_at, fee_payment_id, student:student_id(first_name, last_name)")
      .order("created_at", { ascending: false })
      .limit(100)
      .returns<Omit<Proof, "receipt">[]>(),
  ]);

  const paymentIds = (proofs ?? []).map((p) => p.fee_payment_id).filter((x): x is string => !!x);
  const { data: receipts } = paymentIds.length
    ? await supabase.from("receipts").select("id, receipt_no, fee_payment_id").in("fee_payment_id", paymentIds)
    : { data: [] as { id: string; receipt_no: number; fee_payment_id: string }[] };
  const receiptByPayment = new Map((receipts ?? []).map((r) => [r.fee_payment_id, r]));
  const pending = (proofs ?? []).filter((p) => p.status === "proof_submitted").length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Proof of payment"
        description={`Parents pay the school directly. Record the proof they send, then confirm it to issue a receipt. ${pending} waiting.`}
        actions={
          <RecordDialog
            title="Record proof of payment"
            triggerLabel="Record proof"
            action={recordProofAction}
            successMessage="Proof recorded"
            fields={[
              { name: "studentId", label: "Child", type: "select", required: true, options: students, placeholder: "Select a student" },
              { name: "amount", label: "Amount paid (GH₵)", type: "number", required: true },
              {
                name: "method",
                label: "Method",
                type: "select",
                options: [
                  { value: "mobile_money", label: "Mobile money" },
                  { value: "bank_transfer", label: "Bank transfer" },
                  { value: "cash", label: "Cash" },
                ],
              },
              { name: "reference", label: "Reference or transaction ID", type: "text" },
            ]}
          />
        }
      />
      <Card>
        <CardContent className="pt-6">
          {proofs && proofs.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Child</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {proofs.map((p) => {
                  const receipt = p.fee_payment_id ? receiptByPayment.get(p.fee_payment_id) : undefined;
                  return (
                    <TableRow key={p.id}>
                      <TableCell>{formatDate(p.created_at)}</TableCell>
                      <TableCell className="font-medium">{fullName(p.student)}</TableCell>
                      <TableCell>{formatGHS(toPesewas(p.amount))}</TableCell>
                      <TableCell>{p.reference ?? "—"}</TableCell>
                      <TableCell>
                        <Badge variant={p.status === "confirmed" ? "default" : p.status === "rejected" ? "destructive" : "outline"}>
                          {p.status === "proof_submitted" ? "Waiting" : p.status === "confirmed" ? "Confirmed" : "Rejected"}
                        </Badge>
                        {p.rejection_reason && <p className="mt-1 text-xs text-muted-foreground">{p.rejection_reason}</p>}
                      </TableCell>
                      <TableCell className="space-x-2 text-right">
                        {p.status === "proof_submitted" && (
                          <>
                            <ActionButton label="Confirm" variant="default" action={confirmProofAction.bind(null, p.id)} successMessage="Confirmed. Receipt issued" />
                            <ActionButton label="Reject" variant="destructive" promptLabel="Reason for rejecting this proof" action={rejectProofAction.bind(null, p.id)} successMessage="Rejected" />
                          </>
                        )}
                        {receipt && (
                          <Link className="text-sm underline" href={`/finance/receipts/${receipt.id}`}>
                            Receipt #{receipt.receipt_no}
                          </Link>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">No proofs yet. When a parent sends one, record it here.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
