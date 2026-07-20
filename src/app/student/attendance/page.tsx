import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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
import type { AttendanceStatus } from "@/types/database";

const STATUS_VARIANT: Record<AttendanceStatus, "default" | "secondary" | "destructive" | "outline"> = {
  present: "default",
  late: "secondary",
  excused: "outline",
  absent: "destructive",
};

export default async function StudentAttendancePage() {
  const student = await getCurrentStudent();
  if (!student) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Account not linked.</p>;
  }

  const supabase = await createClient();
  const { data: records } = await supabase
    .from("attendance_records")
    .select("id, date, status, notes")
    .eq("student_id", student.id)
    .order("date", { ascending: false })
    .limit(120)
    .returns<{ id: string; date: string; status: AttendanceStatus; notes: string | null }[]>();

  const total = records?.length ?? 0;
  const present = (records ?? []).filter(
    (r) => r.status === "present" || r.status === "late",
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Attendance"
        description={
          total > 0
            ? `Present ${present} of ${total} recorded days (${Math.round((present / total) * 100)}%).`
            : "No attendance recorded yet."
        }
      />

      <Card>
        <CardContent className="pt-6">
          {records && records.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{r.date}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[r.status]} className="capitalize">
                        {r.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{r.notes ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Nothing recorded yet.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
