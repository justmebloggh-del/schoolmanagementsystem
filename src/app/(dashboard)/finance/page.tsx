import { Plus, Receipt } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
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
import type { PaymentMethod } from "@/types/database";
import { FeeStructureDialog } from "./fee-structure-dialog";
import { RecordPaymentDialog } from "./record-payment-dialog";

const METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: "Cash",
  bank_transfer: "Bank Transfer",
  mobile_money: "Mobile Money",
  cheque: "Cheque",
  other: "Other",
};

const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export default async function FinancePage() {
  const supabase = await createClient();
  const [{ data: structures }, { data: payments }, { data: students }, { data: classes }] =
    await Promise.all([
      supabase
        .from("fee_structures")
        .select("id, name, amount, term, class:class_id(name)")
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .returns<
          {
            id: string;
            name: string;
            amount: number;
            term: string | null;
            class: { name: string } | null;
          }[]
        >(),
      supabase
        .from("fee_payments")
        .select(
          "id, amount, method, reference, paid_on, student:student_id(first_name, last_name), structure:fee_structure_id(name)",
        )
        .order("paid_on", { ascending: false })
        .limit(25)
        .returns<
          {
            id: string;
            amount: number;
            method: PaymentMethod;
            reference: string | null;
            paid_on: string;
            student: { first_name: string; last_name: string } | null;
            structure: { name: string } | null;
          }[]
        >(),
      supabase
        .from("students")
        .select("id, first_name, last_name, student_code")
        .eq("status", "active")
        .order("last_name")
        .returns<
          { id: string; first_name: string; last_name: string; student_code: string }[]
        >(),
      supabase
        .from("classes")
        .select("id, name")
        .order("name")
        .returns<{ id: string; name: string }[]>(),
    ]);

  const totalCollected = (payments ?? []).reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Fees"
        description="Fee structures and student payments."
        actions={
          <div className="flex gap-2">
            <FeeStructureDialog
              classes={classes ?? []}
              trigger={
                <Button variant="outline">
                  <Plus className="h-4 w-4" /> Fee Structure
                </Button>
              }
            />
            <RecordPaymentDialog
              students={students ?? []}
              structures={structures ?? []}
              trigger={
                <Button>
                  <Receipt className="h-4 w-4" /> Record Payment
                </Button>
              }
            />
          </div>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Fee structures</CardTitle>
        </CardHeader>
        <CardContent>
          {structures && structures.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Term</TableHead>
                  <TableHead>Class</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {structures.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell className="font-medium">{f.name}</TableCell>
                    <TableCell>{fmt.format(f.amount)}</TableCell>
                    <TableCell>{f.term ?? "—"}</TableCell>
                    <TableCell>{f.class?.name ?? "All classes"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No fee structures yet. Add one to define what students are charged.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            Recent payments
            {payments && payments.length > 0
              ? ` · ${fmt.format(totalCollected)} across last ${payments.length}`
              : ""}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {payments && payments.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Fee</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Ref</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">
                      {p.student ? `${p.student.first_name} ${p.student.last_name}` : "—"}
                    </TableCell>
                    <TableCell>{p.structure?.name ?? "Ad-hoc"}</TableCell>
                    <TableCell>{fmt.format(p.amount)}</TableCell>
                    <TableCell>{METHOD_LABEL[p.method]}</TableCell>
                    <TableCell>{p.paid_on}</TableCell>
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
    </div>
  );
}
