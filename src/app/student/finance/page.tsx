import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";
import { getCurrentStudent } from "@/features/portal/queries";
import type { PaymentMethod } from "@/types/database";

const METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: "Cash",
  bank_transfer: "Bank Transfer",
  mobile_money: "Mobile Money",
  cheque: "Cheque",
  other: "Other",
};

const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export default async function StudentFinancePage() {
  const student = await getCurrentStudent();
  if (!student) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Account not linked.</p>;
  }

  const supabase = await createClient();
  const [{ data: structures }, { data: payments }] = await Promise.all([
    supabase
      .from("fee_structures")
      .select("id, name, amount, term, class_id")
      .is("deleted_at", null)
      .returns<
        { id: string; name: string; amount: number; term: string | null; class_id: string | null }[]
      >(),
    supabase
      .from("fee_payments")
      .select("id, amount, method, reference, paid_on, structure:fee_structure_id(name)")
      .eq("student_id", student.id)
      .order("paid_on", { ascending: false })
      .returns<
        {
          id: string;
          amount: number;
          method: PaymentMethod;
          reference: string | null;
          paid_on: string;
          structure: { name: string } | null;
        }[]
      >(),
  ]);

  const applicable = (structures ?? []).filter(
    (f) => !f.class_id || f.class_id === student.class_id,
  );
  const charged = applicable.reduce((s, f) => s + f.amount, 0);
  const paid = (payments ?? []).reduce((s, p) => s + p.amount, 0);
  const balance = charged - paid;

  return (
    <div className="space-y-6">
      <PageHeader title="Finance" description="Your fees, payments, and balance." />

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Charged", value: fmt.format(charged) },
          { label: "Paid", value: fmt.format(paid) },
          {
            label: "Balance",
            value: balance > 0 ? fmt.format(balance) : "Cleared",
          },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="pt-6">
              <p className="text-xl font-semibold sm:text-2xl">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Fees for {student.class?.name ?? "your class"}</CardTitle>
        </CardHeader>
        <CardContent>
          {applicable.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fee</TableHead>
                  <TableHead>Term</TableHead>
                  <TableHead>Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {applicable.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell className="font-medium">{f.name}</TableCell>
                    <TableCell>{f.term ?? "—"}</TableCell>
                    <TableCell>{fmt.format(f.amount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No fees set for your class yet.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payment history</CardTitle>
        </CardHeader>
        <CardContent>
          {payments && payments.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Fee</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Receipt</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{p.paid_on}</TableCell>
                    <TableCell>{p.structure?.name ?? "Ad-hoc"}</TableCell>
                    <TableCell>{fmt.format(p.amount)}</TableCell>
                    <TableCell>{METHOD_LABEL[p.method]}</TableCell>
                    <TableCell>{p.reference ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No payments recorded yet.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pay online</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Online payment (mobile money, card, bank transfer) is being set up by
            your school and will appear here once a payment provider is
            connected. For now, pay at the school office — payments show up in
            your history immediately after the accountant records them.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
