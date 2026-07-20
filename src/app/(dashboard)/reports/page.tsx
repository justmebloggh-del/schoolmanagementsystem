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
import type { AttendanceStatus, StudentStatus } from "@/types/database";

const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

function daysAgoISO(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

export default async function ReportsPage() {
  const supabase = await createClient();
  const since = daysAgoISO(30);

  const [
    { data: studentRows },
    { data: attendanceRows },
    { data: resultRows },
    { data: paymentRows },
    { count: staffCount },
  ] = await Promise.all([
    supabase
      .from("students")
      .select("status")
      .returns<{ status: StudentStatus }[]>(),
    supabase
      .from("attendance_records")
      .select("status")
      .gte("date", since)
      .returns<{ status: AttendanceStatus }[]>(),
    supabase
      .from("exam_results")
      .select("score, max_score")
      .returns<{ score: number; max_score: number }[]>(),
    supabase
      .from("fee_payments")
      .select("amount")
      .returns<{ amount: number }[]>(),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true)
      .is("deleted_at", null),
  ]);

  const studentsByStatus = new Map<string, number>();
  for (const s of studentRows ?? []) {
    studentsByStatus.set(s.status, (studentsByStatus.get(s.status) ?? 0) + 1);
  }
  const totalStudents = studentRows?.length ?? 0;

  const attendanceTotal = attendanceRows?.length ?? 0;
  const presentCount = (attendanceRows ?? []).filter(
    (r) => r.status === "present" || r.status === "late",
  ).length;
  const attendanceRate =
    attendanceTotal > 0 ? Math.round((presentCount / attendanceTotal) * 100) : null;

  const scoreSum = (resultRows ?? []).reduce((sum, r) => sum + r.score, 0);
  const maxSum = (resultRows ?? []).reduce((sum, r) => sum + r.max_score, 0);
  const averageScore = maxSum > 0 ? Math.round((scoreSum / maxSum) * 100) : null;

  const feesCollected = (paymentRows ?? []).reduce((sum, p) => sum + p.amount, 0);

  const stats = [
    { label: "Students", value: String(totalStudents) },
    { label: "Active staff", value: String(staffCount ?? 0) },
    {
      label: "Attendance (30 days)",
      value: attendanceRate != null ? `${attendanceRate}%` : "—",
    },
    {
      label: "Avg exam score",
      value: averageScore != null ? `${averageScore}%` : "—",
    },
    { label: "Fees collected", value: fmt.format(feesCollected) },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Reports"
        description="A snapshot of your school across modules."
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="pt-6">
              <p className="text-2xl font-semibold">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Students by status</CardTitle>
        </CardHeader>
        <CardContent>
          {totalStudents > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Count</TableHead>
                  <TableHead>Share</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...studentsByStatus.entries()].map(([status, count]) => (
                  <TableRow key={status}>
                    <TableCell className="font-medium capitalize">{status}</TableCell>
                    <TableCell>{count}</TableCell>
                    <TableCell>{Math.round((count / totalStudents) * 100)}%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No students enrolled yet.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
