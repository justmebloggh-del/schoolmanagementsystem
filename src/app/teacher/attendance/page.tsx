import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/dashboard/page-header";
import { AttendanceForm } from "@/app/(dashboard)/attendance/attendance-form";
import type { AttendanceStatus } from "@/types/database";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default async function TeacherAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; date?: string }>;
}) {
  const { classId, date: dateParam } = await searchParams;
  const date = dateParam || todayISO();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: classes } = await supabase
    .from("classes")
    .select("id, name, class_teacher_id")
    .order("name")
    .returns<{ id: string; name: string; class_teacher_id: string | null }[]>();

  // Class-teacher classes first — that's who usually marks the register.
  const sorted = [...(classes ?? [])].sort(
    (a, b) =>
      Number(b.class_teacher_id === user?.id) - Number(a.class_teacher_id === user?.id),
  );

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

  return (
    <div className="space-y-6">
      <PageHeader title="Attendance" description="Mark the daily register for a class." />

      <Card>
        <CardContent className="pt-6">
          <form action="/teacher/attendance" className="flex flex-wrap items-end gap-3">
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
                {sorted.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.class_teacher_id === user?.id ? " (my class)" : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="date">Date</Label>
              <Input id="date" name="date" type="date" defaultValue={date} required className="h-9 w-40" />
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
                No active students in this class.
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
