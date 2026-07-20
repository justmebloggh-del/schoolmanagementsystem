import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";
import { STAFF_ROLES } from "@/lib/roles";
import type { PayrollStatus } from "@/types/database";
import { MarkPaidButton } from "./mark-paid-button";
import { PayrollDialog } from "./payroll-dialog";

const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

function currentPeriod() {
  return new Date().toISOString().slice(0, 7);
}

export default async function PayrollPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const { period: periodParam } = await searchParams;
  const period = periodParam || currentPeriod();

  const supabase = await createClient();
  const [{ data: records }, { data: staff }] = await Promise.all([
    supabase
      .from("payroll_records")
      .select(
        "id, period, base_salary, allowances, deductions, status, paid_on, staff:profile_id(full_name)",
      )
      .eq("period", period)
      .order("created_at")
      .returns<
        {
          id: string;
          period: string;
          base_salary: number;
          allowances: number;
          deductions: number;
          status: PayrollStatus;
          paid_on: string | null;
          staff: { full_name: string } | null;
        }[]
      >(),
    supabase
      .from("profiles")
      .select("id, full_name")
      .in("role", STAFF_ROLES)
      .eq("is_active", true)
      .is("deleted_at", null)
      .order("full_name")
      .returns<{ id: string; full_name: string }[]>(),
  ]);

  const totalNet = (records ?? []).reduce(
    (sum, r) => sum + r.base_salary + r.allowances - r.deductions,
    0,
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Payroll"
        description="Monthly salary records per staff member."
        actions={
          <PayrollDialog
            staff={staff ?? []}
            defaultPeriod={period}
            trigger={
              <Button>
                <Plus className="h-4 w-4" /> New Record
              </Button>
            }
          />
        }
      />

      <Card>
        <CardContent className="pt-6">
          <form action="/payroll" className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="period">Period</Label>
              <Input
                id="period"
                name="period"
                type="month"
                defaultValue={period}
                className="h-9 w-44"
              />
            </div>
            <Button type="submit" variant="outline">
              View
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          {records && records.length > 0 ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Staff</TableHead>
                    <TableHead>Base</TableHead>
                    <TableHead>Allowances</TableHead>
                    <TableHead>Deductions</TableHead>
                    <TableHead>Net</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-24" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">
                        {r.staff?.full_name ?? "—"}
                      </TableCell>
                      <TableCell>{fmt.format(r.base_salary)}</TableCell>
                      <TableCell>{fmt.format(r.allowances)}</TableCell>
                      <TableCell>{fmt.format(r.deductions)}</TableCell>
                      <TableCell className="font-medium">
                        {fmt.format(r.base_salary + r.allowances - r.deductions)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={r.status === "paid" ? "default" : "outline"}>
                          {r.status === "paid" ? `Paid ${r.paid_on ?? ""}` : "Pending"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {r.status === "pending" ? <MarkPaidButton recordId={r.id} /> : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <p className="mt-3 text-right text-sm text-muted-foreground">
                Total net for {period}: <span className="font-medium">{fmt.format(totalNet)}</span>
              </p>
            </>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No payroll records for {period} yet.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
