import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/page-header";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default async function TeacherOverviewPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const today = todayISO();

  const [
    { data: myClasses },
    { data: mySubjects },
    { data: ungraded },
    { data: exams },
    { data: announcements },
    { count: attendanceToday },
  ] = await Promise.all([
    supabase
      .from("classes")
      .select("id, name")
      .eq("class_teacher_id", user?.id ?? "")
      .returns<{ id: string; name: string }[]>(),
    supabase
      .from("subjects")
      .select("id, name")
      .eq("teacher_id", user?.id ?? "")
      .returns<{ id: string; name: string }[]>(),
    supabase
      .from("assignment_submissions")
      .select("id, assignment:assignment_id(title)")
      .is("graded_at", null)
      .limit(10)
      .returns<{ id: string; assignment: { title: string } | null }[]>(),
    supabase
      .from("exams")
      .select("id, name, exam_date, class:class_id(name)")
      .is("deleted_at", null)
      .gte("exam_date", today)
      .order("exam_date")
      .limit(5)
      .returns<
        { id: string; name: string; exam_date: string | null; class: { name: string } | null }[]
      >(),
    supabase
      .from("announcements")
      .select("id, title, published_at")
      .is("deleted_at", null)
      .in("audience", ["all", "staff"])
      .order("published_at", { ascending: false })
      .limit(3)
      .returns<{ id: string; title: string; published_at: string }[]>(),
    supabase
      .from("attendance_records")
      .select("id", { count: "exact", head: true })
      .eq("date", today),
  ]);

  const stats = [
    { label: "My classes", value: String(myClasses?.length ?? 0), href: "/teacher/classes" },
    { label: "My subjects", value: String(mySubjects?.length ?? 0), href: "/teacher/classes" },
    {
      label: "Submissions to grade",
      value: String(ungraded?.length ?? 0),
      href: "/teacher/assignments",
    },
    {
      label: "Attendance marked today",
      value: String(attendanceToday ?? 0),
      href: "/teacher/attendance",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Staff Portal" description="Your teaching workspace." />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href}>
            <Card className="transition-colors hover:bg-muted/40">
              <CardContent className="pt-6">
                <p className="text-2xl font-semibold">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Upcoming exams</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {exams && exams.length > 0 ? (
              exams.map((e) => (
                <div key={e.id} className="flex items-center justify-between gap-2 text-sm">
                  <span>
                    {e.name}
                    <span className="text-muted-foreground"> · {e.class?.name ?? ""}</span>
                  </span>
                  <span className="text-xs text-muted-foreground">{e.exam_date ?? "—"}</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No exams scheduled.</p>
            )}
            <Link href="/teacher/exams" className="block pt-1 text-sm text-primary hover:underline">
              Manage exams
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
            <Link
              href="/teacher/announcements"
              className="block pt-1 text-sm text-primary hover:underline"
            >
              View all
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
