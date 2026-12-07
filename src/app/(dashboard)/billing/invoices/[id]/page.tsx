import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/page-header";
import { PrintButton } from "@/app/student/results/print-button";
import type { InvoiceStatus } from "@/types/database";

const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: invoice }, { data: lineItems }, { data: profile }] = await Promise.all([
    supabase
      .from("invoices")
      .select(
        "id, invoice_number, status, currency, subtotal, discount_total, tax_total, total, amount_paid, amount_due, billing_period_start, billing_period_end, issued_at, due_date, paid_at, notes, schools(name)",
      )
      .eq("id", id)
      .single<{
        id: string;
        invoice_number: string;
        status: InvoiceStatus;
        currency: string;
        subtotal: number;
        discount_total: number;
        tax_total: number;
        total: number;
        amount_paid: number;
        amount_due: number;
        billing_period_start: string | null;
        billing_period_end: string | null;
        issued_at: string;
        due_date: string | null;
        paid_at: string | null;
        notes: string | null;
        schools: { name: string } | null;
      }>(),
    supabase
      .from("invoice_line_items")
      .select("id, description, quantity, unit_amount, amount")
      .eq("invoice_id", id)
      .order("created_at")
      .returns<{ id: string; description: string; quantity: number; unit_amount: number; amount: number }[]>(),
    supabase
      .from("profiles")
      .select("school_id, schools(name, school_billing_profiles(billing_name, billing_address, tax_id))")
      .single<{
        school_id: string | null;
        schools: {
          name: string;
          school_billing_profiles: { billing_name: string | null; billing_address: string | null; tax_id: string | null }[];
        } | null;
      }>(),
  ]);

  if (!invoice) {
    notFound();
  }

  const billingProfile = profile?.schools?.school_billing_profiles?.[0];

  return (
    <div className="mx-auto max-w-2xl space-y-6 print:max-w-full">
      <PageHeader
        title={`Invoice ${invoice.invoice_number}`}
        description={invoice.status === "paid" ? "Paid" : "Payment pending"}
        actions={<PrintButton />}
      />

      <Card>
        <CardContent className="space-y-6 pt-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-lg font-bold text-primary">Gaffer</p>
              <p className="text-sm text-muted-foreground">
                {billingProfile?.billing_name ?? invoice.schools?.name}
              </p>
              {billingProfile?.billing_address ? (
                <p className="text-sm text-muted-foreground">{billingProfile.billing_address}</p>
              ) : null}
              {billingProfile?.tax_id ? (
                <p className="text-xs text-muted-foreground">Tax ID: {billingProfile.tax_id}</p>
              ) : null}
            </div>
            <div className="text-right">
              <Badge variant={invoice.status === "paid" ? "default" : "secondary"} className="capitalize">
                {invoice.status}
              </Badge>
              <p className="mt-1 text-sm text-muted-foreground">
                Issued {new Date(invoice.issued_at).toLocaleDateString()}
              </p>
              {invoice.due_date ? (
                <p className="text-sm text-muted-foreground">
                  Due {new Date(invoice.due_date).toLocaleDateString()}
                </p>
              ) : null}
              {invoice.paid_at ? (
                <p className="text-sm text-muted-foreground">
                  Paid {new Date(invoice.paid_at).toLocaleDateString()}
                </p>
              ) : null}
            </div>
          </div>

          {invoice.billing_period_start && invoice.billing_period_end ? (
            <p className="text-sm text-muted-foreground">
              Billing period: {new Date(invoice.billing_period_start).toLocaleDateString()} –{" "}
              {new Date(invoice.billing_period_end).toLocaleDateString()}
            </p>
          ) : null}

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="py-2">Description</th>
                <th className="py-2 text-right">Qty</th>
                <th className="py-2 text-right">Unit</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {(lineItems ?? []).map((li) => (
                <tr key={li.id} className="border-b">
                  <td className="py-2">{li.description}</td>
                  <td className="py-2 text-right">{li.quantity}</td>
                  <td className="py-2 text-right">{fmt.format(li.unit_amount)}</td>
                  <td className="py-2 text-right">{fmt.format(li.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ml-auto max-w-xs space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{fmt.format(invoice.subtotal)}</span>
            </div>
            {invoice.discount_total > 0 ? (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Discount</span>
                <span>-{fmt.format(invoice.discount_total)}</span>
              </div>
            ) : null}
            {invoice.tax_total > 0 ? (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax</span>
                <span>{fmt.format(invoice.tax_total)}</span>
              </div>
            ) : null}
            <div className="flex justify-between border-t pt-1 text-base font-semibold">
              <span>Total ({invoice.currency})</span>
              <span>{fmt.format(invoice.total)}</span>
            </div>
            {invoice.amount_due > 0 ? (
              <div className="flex justify-between text-destructive">
                <span>Amount due</span>
                <span>{fmt.format(invoice.amount_due)}</span>
              </div>
            ) : null}
          </div>

          {invoice.notes ? (
            <p className="text-xs text-muted-foreground">{invoice.notes}</p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
