import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { LinkTabs } from "@/components/dashboard/link-tabs";
import { StatTile } from "@/components/brand/stat-tile";
import { StatusBadge, type StatusKey } from "@/components/brand/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatGHS, toPesewas } from "@/lib/money";
import { formatDate, fullName } from "@/lib/format";
import { availableProviders } from "@/features/fee-payments/providers";
import { PayForm } from "./pay-form";

type Tab = "fees" | "attendance" | "results";

export default async function ChildPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab: rawTab } = await searchParams;
  const tab: Tab = rawTab === "attendance" || rawTab === "results" ? rawTab : "fees";

  const supabase = await createClient();
  const { data: child } = await supabase
    .from("students")
    .select("id, school_id, first_name, last_name, student_code, classes(name)")
    .eq("id", id)
    .maybeSingle<{ id: string; school_id: string; first_name: string; last_name: string; student_code: string; classes: { name: string } | null }>();
  if (!child) notFound();

  const tabs = (["fees", "attendance", "results"] as const).map((t) => ({
    value: t,
    label: t[0].toUpperCase() + t.slice(1),
    href: `/parent/children/${id}?tab=${t}`,
  }));

  return (
    <div className="space-y-6">
      <div>
        <Link href="/parent" className="text-sm text-muted-foreground hover:underline">
          ← My children
        </Link>
        <h1 className="mt-1 text-2xl font-semibold">{fullName(child)}</h1>
        <p className="text-muted-foreground">
          {child.classes?.name ?? "No class yet"} · {child.student_code}
        </p>
      </div>
      <LinkTabs tabs={tabs} active={tab} />
      {tab === "fees" && <Fees childId={id} schoolId={child.school_id} />}
      {tab === "attendance" && <Attendance childId={id} />}
      {tab === "results" && <Results childId={id} />}
    </div>
  );
}

async function Fees({ childId, schoolId }: { childId: string; schoolId: string }) {
  const supabase = await createClient();
  const [{ data: summary }, { data: payments }, { data: online }] = await Promise.all([
    supabase.rpc("student_fee_summary", { p_student: childId }),
    supabase
      .from("fee_payments")
      .select("id, amount, method, paid_on, receipts(id, receipt_no)")
      .eq("student_id", childId)
      .order("paid_on", { ascending: false })
      .limit(30)
      .returns<{ id: string; amount: number; method: string; paid_on: string; receipts: { id: string; receipt_no: number } | { id: string; receipt_no: number }[] | null }[]>(),
    supabase
      .from("online_fee_payments")
      .select("id, amount, provider, status, failure_reason, created_at, reference")
      .eq("student_id", childId)
      .neq("status", "succeeded")
      .order("created_at", { ascending: false })
      .limit(5)
      .returns<{ id: string; amount: number; provider: string; status: string; failure_reason: string | null; created_at: string; reference: string }[]>(),
  ]);

  const s = summary?.[0] ?? { charged: 0, paid: 0, balance: 0 };
  const admin = createAdminClient();
  const { data: school } = await admin
    .from("schools")
    .select("online_payments_enabled, paystack_subaccount_code, hubtel_pos_id")
    .eq("id", schoolId)
    .single<{ online_payments_enabled: boolean; paystack_subaccount_code: string | null; hubtel_pos_id: string | null }>();
  const providers = school
    ? availableProviders({ onlinePaymentsEnabled: school.online_payments_enabled, paystackSubaccountCode: school.paystack_subaccount_code, hubtelPosId: school.hubtel_pos_id })
    : [];
  const balance = Number(s.balance);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label="Charged" value={formatGHS(toPesewas(Number(s.charged)))} />
        <StatTile label="Paid" value={formatGHS(toPesewas(Number(s.paid)))} />
        <StatTile label="Outstanding" value={formatGHS(toPesewas(balance))} />
      </div>

      {balance <= 0 ? (
        <p className="rounded-xl border bg-green-50 p-4 text-green-800">Nothing is outstanding. Thank you.</p>
      ) : providers.length > 0 ? (
        <PayForm studentId={childId} balance={balance} providers={providers} />
      ) : (
        <p className="rounded-xl border bg-card p-4 text-muted-foreground">Online payment is not set up for this school yet. Please pay at the school office or by the school&apos;s bank or mobile money details.</p>
      )}

      {online && online.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <h2 className="mb-3 font-semibold">Payments not completed</h2>
            <ul className="divide-y text-sm">
              {online.map((o) => (
                <li key={o.id} className="flex items-center justify-between py-2">
                  <span>
                    {formatDate(o.created_at)} · {formatGHS(toPesewas(Number(o.amount)))} via {o.provider}
                    {o.failure_reason && <span className="block text-muted-foreground">{o.failure_reason}</span>}
                  </span>
                  <StatusBadge status={o.status === "failed" ? "rejected" : "proof"} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-6">
          <h2 className="mb-3 font-semibold">Payments and receipts</h2>
          {payments && payments.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Receipt</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => {
                  // One receipt per payment: the API returns an object, not a list.
                  const receipt = Array.isArray(p.receipts) ? p.receipts[0] : p.receipts;
                  return (
                  <TableRow key={p.id}>
                    <TableCell>{formatDate(p.paid_on)}</TableCell>
                    <TableCell className="capitalize">{p.method.replace("_", " ")}</TableCell>
                    <TableCell className="tabular-nums">{formatGHS(toPesewas(Number(p.amount)))}</TableCell>
                    <TableCell>
                      {receipt ? (
                        <Link className="underline" href={`/parent/receipts/${receipt.id}`}>
                          No. {String(receipt.receipt_no).padStart(6, "0")}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                  </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">No payments yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

async function Attendance({ childId }: { childId: string }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("attendance_records")
    .select("id, date, status")
    .eq("student_id", childId)
    .order("date", { ascending: false })
    .limit(60)
    .returns<{ id: string; date: string; status: string }[]>();
  const rows = data ?? [];
  const count = (st: string) => rows.filter((r) => r.status === st).length;
  const key = (st: string): StatusKey => (st === "present" ? "present" : st === "late" ? "late" : st === "excused" ? "sick" : "absent");

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label="Present" value={String(count("present"))} hint="last 60 school days recorded" />
        <StatTile label="Absent" value={String(count("absent"))} />
        <StatTile label="Late" value={String(count("late"))} />
      </div>
      <Card>
        <CardContent className="pt-6">
          {rows.length > 0 ? (
            <ul className="divide-y text-sm">
              {rows.slice(0, 20).map((r) => (
                <li key={r.id} className="flex items-center justify-between py-2">
                  <span>{formatDate(r.date)}</span>
                  <StatusBadge status={key(r.status)} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">No attendance recorded yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

async function Results({ childId }: { childId: string }) {
  const supabase = await createClient();
  // Only results the school has released are returned (row level security).
  const { data } = await supabase
    .from("subject_scores")
    .select("id, final_score, class_total, exam_score, subject:subject_id(name), term:term_id(name)")
    .eq("student_id", childId)
    .is("deleted_at", null)
    .returns<{ id: string; final_score: number | null; class_total: number | null; exam_score: number | null; subject: { name: string } | null; term: { name: string } | null }[]>();
  const rows = data ?? [];
  if (rows.length === 0) {
    return <p className="rounded-xl border bg-card p-6 text-center text-muted-foreground">No results have been released yet. The school will tell you when they are ready.</p>;
  }
  const byTerm = new Map<string, typeof rows>();
  for (const r of rows) byTerm.set(r.term?.name ?? "Term", [...(byTerm.get(r.term?.name ?? "Term") ?? []), r]);

  return (
    <div className="space-y-6">
      {[...byTerm.entries()].map(([term, items]) => (
        <Card key={term}>
          <CardContent className="pt-6">
            <h2 className="mb-3 font-semibold">{term}</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Subject</TableHead>
                  <TableHead>Class score</TableHead>
                  <TableHead>Exam</TableHead>
                  <TableHead>Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.subject?.name ?? "—"}</TableCell>
                    <TableCell className="tabular-nums">{r.class_total ?? "—"}</TableCell>
                    <TableCell className="tabular-nums">{r.exam_score ?? "—"}</TableCell>
                    <TableCell className="tabular-nums font-semibold">{r.final_score ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
