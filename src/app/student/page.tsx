import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/page-header";
import { FileDownloadButton } from "@/components/files/file-buttons";
import { getCurrentStudent } from "@/features/portal/queries";

const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default async function StudentOverviewPage() {
  const student = await getCurrentStudent();
  if (!student) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        Your account is not linked to a student record yet. Ask your school
        administrator.
      </p>
    );
  }

  const supabase = await createClient();
  const today = todayISO();

  const [
    { data: attendance },
    { data: structures },
    { data: payments },
    { data: assignments },
    { data: submissions },
    { data: exams },
    { data: results },
    { data: announcements },
    { data: events },
  ] = await Promise.all([
    supabase
      .from("attendance_records")
      .select("status")
      .eq("student_id", student.id)
      .returns<{ status: string }[]>(),
    supabase
      .from("fee_structures")
      .select("amount, class_id")
      .is("deleted_at", null)
      .returns<{ amount: number; class_id: string | null }[]>(),
    supabase
      .from("fee_payments")
      .select("amount")
      .eq("student_id", student.id)
      .returns<{ amount: number }[]>(),
    supabase
      .from("assignments")
      .select("id, title, due_date, subject:subject_id(name)")
      .is("deleted_at", null)
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(5)
      .returns<
        { id: string; title: string; due_date: string | null; subject: { name: string } | null }[]
      >(),
    supabase
      .from("assignment_submissions")
      .select("assignment_id")
      .eq("student_id", student.id)
      .returns<{ assignment_id: string }[]>(),
    student.class_id
      ? supabase
          .from("exams")
          .select("id, name, exam_date, attachment_path")
          .eq("class_id", student.class_id)
          .is("deleted_at", null)
          .gte("exam_date", today)
          .order("exam_date")
          .limit(3)
          .returns<
            { id: string; name: string; exam_date: string | null; attachment_path: string | null }[]
          >()
      : Promise.resolve({
          data: [] as {
            id: string;
            name: string;
            exam_date: string | null;
            attachment_path: string | null;
          }[],
        }),
    supabase
      .from("exam_results")
      .select("score, max_score, subject:subject_id(name), exam:exam_id(name)")
      .eq("student_id", student.id)
      .order("created_at", { ascending: false })
      .limit(5)
      .returns<
        {
          score: number;
          max_score: number;
          subject: { name: string } | null;
          exam: { name: string } | null;
        }[]
      >(),
    supabase
      .from("announcements")
      .select("id, title, published_at")
      .is("deleted_at", null)
      .in("audience", ["all", "students"])
      .order("published_at", { ascending: false })
      .limit(3)
      .returns<{ id: string; title: string; published_at: string }[]>(),
    supabase
      .from("school_events")
      .select("id, title, starts_on")
      .is("deleted_at", null)
      .gte("starts_on", today)
      .order("starts_on")
      .limit(3)
      .returns<{ id: string; title: string; starts_on: string }[]>(),
  ]);

  const attendanceTotal = attendance?.length ?? 0;
  const present = (attendance ?? []).filter(
    (a) => a.status === "present" || a.status === "late",
  ).length;
  const attendanceRate =
    attendanceTotal > 0 ? Math.round((present / attendanceTotal) * 100) : null;

  const charged = (structures ?? [])
    .filter((f) => !f.class_id || f.class_id === student.class_id)
    .reduce((sum, f) => sum + f.amount, 0);
  const paid = (payments ?? []).reduce((sum, p) => sum + p.amount, 0);
  const balance = charged - paid;

  const submittedIds = new Set((submissions ?? []).map((s) => s.assignment_id));
  const pendingAssignments = (assignments ?? []).filter((a) => !submittedIds.has(a.id));

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${student.first_name}`}
        description={`${student.class?.name ?? "No class assigned"} · ${student.student_code}`}
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          {
            label: "Attendance",
            value: attendanceRate != null ? `${attendanceRate}%` : "—",
          },
          {
            label: "Fee balance",
            value: balance > 0 ? fmt.format(balance) : "Cleared",
          },
          { label: "Assignments due", value: String(pendingAssignments.length) },
          { label: "Upcoming exams", value: String(exams?.length ?? 0) },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="pt-6">
              <p className="text-2xl font-semibold">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Assignments to submit</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {pendingAssignments.length > 0 ? (
              pendingAssignments.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-2 text-sm">
                  <span>
                    {a.title}
                    {a.subject ? (
                      <span className="text-muted-foreground"> · {a.subject.name}</span>
                    ) : null}
                  </span>
                  <Badge variant="outline">{a.due_date ?? "No due date"}</Badge>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">All caught up.</p>
            )}
            <Link href="/student/assignments" className="block pt-1 text-sm text-primary hover:underline">
              View all assignments
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming exams</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {exams && exams.length > 0 ? (
              exams.map((e) => (
                <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span>{e.name}</span>
                  <span className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{e.exam_date ?? ""}</span>
                    {e.attachment_path ? (
                      <FileDownloadButton filePath={e.attachment_path} label="Timetable" />
                    ) : null}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No exams scheduled.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {results && results.length > 0 ? (
              results.map((r, i) => (
                <div key={i} className="flex items-center justify-between gap-2 text-sm">
                  <span>
                    {r.subject?.name ?? "—"}
                    <span className="text-muted-foreground"> · {r.exam?.name ?? ""}</span>
                  </span>
                  <span className="font-medium">
                    {r.score}/{r.max_score}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No results recorded yet.</p>
            )}
            <Link href="/student/results" className="block pt-1 text-sm text-primary hover:underline">
              View all results
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Announcements</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {announcements && announcements.length > 0 ? (
              announcements.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-2 text-sm">
                  <span>{a.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {a.published_at.slice(0, 10)}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">Nothing posted yet.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming events</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {events && events.length > 0 ? (
              events.map((e) => (
                <div key={e.id} className="flex items-center justify-between gap-2 text-sm">
                  <span>{e.title}</span>
                  <span className="text-xs text-muted-foreground">{e.starts_on}</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No events scheduled.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
