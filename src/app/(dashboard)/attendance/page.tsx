import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/dashboard/page-header";
import type { AttendanceStatus } from "@/types/database";
import { AttendanceForm } from "./attendance-form";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; date?: string }>;
}) {
  const { classId, date: dateParam } = await searchParams;
  const date = dateParam || todayISO();

  const supabase = await createClient();
  const { data: classes } = await supabase
    .from("classes")
    .select("id, name")
    .order("name")
    .returns<{ id: string; name: string }[]>();

  let students: {
    id: string;
    first_name: string;
    last_name: string;
    student_code: string;
    status: AttendanceStatus | null;
  }[] = [];

  if (classId) {
    const [{ data: classStudents }, { data: records }] = await Promise.all([
      supabase
        .from("students")
        .select("id, first_name, last_name, student_code")
        .eq("class_id", classId)
        .eq("status", "active")
        .order("last_name")
        .returns<
          { id: string; first_name: string; last_name: string; student_code: string }[]
        >(),
      supabase
        .from("attendance_records")
        .select("student_id, status")
        .eq("class_id", classId)
        .eq("date", date)
        .returns<{ student_id: string; status: AttendanceStatus }[]>(),
    ]);

    const statusByStudent = new Map((records ?? []).map((r) => [r.student_id, r.status]));
    students = (classStudents ?? []).map((s) => ({
      ...s,
      status: statusByStudent.get(s.id) ?? null,
    }));
  }

  const selectedClass = (classes ?? []).find((c) => c.id === classId);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Attendance"
        description="Mark daily attendance for a class."
        actions={
          <Button
            variant="outline"
            nativeButton={false}
            render={
              <Link href="/attendance/term-totals">
                <CalendarCheck className="h-4 w-4" /> Term totals
              </Link>
            }
          />
        }
      />

      <Card>
        <CardContent className="pt-6">
          <form action="/attendance" className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="classId">Class</Label>
              <select
                id="classId"
                name="classId"
                defaultValue={classId ?? ""}
                required
                className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
              >
                <option value="" disabled>
                  Select a class
                </option>
                {(classes ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                name="date"
                type="date"
                defaultValue={date}
                required
                className="h-9 w-40"
              />
            </div>
            <Button type="submit" variant="outline">
              View
            </Button>
          </form>
        </CardContent>
      </Card>

      {classId ? (
        <Card>
          <CardContent className="pt-6">
            {students.length > 0 ? (
              <AttendanceForm classId={classId} date={date} students={students} />
            ) : (
              <p className="py-10 text-center text-sm text-muted-foreground">
                {selectedClass
                  ? "No active students in this class yet."
                  : "That class could not be found."}
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
        <p className="text-sm text-muted-foreground">
          Choose a class and date above to mark attendance.
        </p>
      )}
    </div>
  );
}
