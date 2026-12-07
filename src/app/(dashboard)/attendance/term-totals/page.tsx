import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/dashboard/page-header";
import { getCurrentTerm } from "@/features/portal/queries";
import { TotalDaysForm } from "./total-days-form";
import { StudentTermAttendanceForm } from "./student-term-attendance-form";

const SELECT_CLASS =
  "h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

export default async function TermAttendanceTotalsPage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; termId?: string }>;
}) {
  const { classId, termId: termIdParam } = await searchParams;
  const supabase = await createClient();
  const currentTerm = await getCurrentTerm();
  const termId = termIdParam ?? currentTerm?.id ?? "";

  const [{ data: classes }, { data: terms }] = await Promise.all([
    supabase.from("classes").select("id, name").order("name").returns<{ id: string; name: string }[]>(),
    supabase
      .from("terms")
      .select("id, name")
      .is("deleted_at", null)
      .order("starts_on", { ascending: false })
      .returns<{ id: string; name: string }[]>(),
  ]);

  let schoolTotalDays: number | null = null;
  let classTotalDays: number | null = null;
  let students: {
    id: string;
    first_name: string;
    last_name: string;
    student_code: string;
    days_present: number | null;
  }[] = [];

  if (termId) {
    const { data: totalsRows } = await supabase
      .from("term_attendance_totals")
      .select("class_id, total_days")
      .eq("term_id", termId)
      .returns<{ class_id: string | null; total_days: number }[]>();

    schoolTotalDays = totalsRows?.find((r) => r.class_id === null)?.total_days ?? null;
    classTotalDays = classId
      ? totalsRows?.find((r) => r.class_id === classId)?.total_days ?? null
      : null;
  }

  const resolvedTotalDays = classTotalDays ?? schoolTotalDays ?? 0;

  if (termId && classId) {
    const [{ data: classStudents }, { data: attendanceRows }] = await Promise.all([
      supabase
        .from("students")
        .select("id, first_name, last_name, student_code")
        .eq("class_id", classId)
        .eq("status", "active")
        .order("last_name")
        .returns<{ id: string; first_name: string; last_name: string; student_code: string }[]>(),
      supabase
        .from("student_term_attendance")
        .select("student_id, days_present")
        .eq("term_id", termId)
        .eq("class_id", classId)
        .returns<{ student_id: string; days_present: number }[]>(),
    ]);

    const byStudent = new Map((attendanceRows ?? []).map((r) => [r.student_id, r.days_present]));
    students = (classStudents ?? []).map((s) => ({
      ...s,
      days_present: byStudent.get(s.id) ?? null,
    }));
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Term attendance totals"
        description="End-of-term totals feed the attendance line on report cards."
      />

      <Card>
        <CardHeader>
          <CardTitle>School-wide default</CardTitle>
          <CardDescription>
            Total school days for the term. Used for any class without its own override below.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {termId ? (
            <TotalDaysForm termId={termId} currentTotalDays={schoolTotalDays} label="Total school days" />
          ) : (
            <p className="text-sm text-muted-foreground">Pick a term below first.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <form action="/attendance/term-totals" className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="termId">Term</Label>
              <select id="termId" name="termId" defaultValue={termId} required className={SELECT_CLASS}>
                <option value="" disabled>
                  Select a term
                </option>
                {(terms ?? []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="classId">Class</Label>
              <select id="classId" name="classId" defaultValue={classId ?? ""} required className={SELECT_CLASS}>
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
            <Button type="submit" variant="outline">
              View
            </Button>
          </form>
        </CardContent>
      </Card>

      {termId && classId ? (
        <Card>
          <CardHeader>
            <CardTitle>Class override (optional)</CardTitle>
            <CardDescription>
              Only needed if this class had a different number of school days than the default above.
              Currently resolves to <strong>{resolvedTotalDays}</strong> day(s).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TotalDaysForm
              termId={termId}
              classId={classId}
              currentTotalDays={classTotalDays}
              label="Total school days for this class"
            />
          </CardContent>
        </Card>
      ) : null}

      {termId && classId ? (
        <Card>
          <CardHeader>
            <CardTitle>Days present per pupil</CardTitle>
            <CardDescription>Absent and attendance % compute automatically.</CardDescription>
          </CardHeader>
          <CardContent>
            {students.length > 0 ? (
              <StudentTermAttendanceForm
                termId={termId}
                classId={classId}
                totalDays={resolvedTotalDays}
                students={students}
              />
            ) : (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No active students in this class yet.
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
        <p className="text-sm text-muted-foreground">
          Choose a term and class above to record days present.
        </p>
      )}
    </div>
  );
}
